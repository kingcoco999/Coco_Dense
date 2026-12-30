package com.coco.dense;

import java.text.Normalizer;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.BiFunction;
import java.util.regex.Pattern;

/**
 * One in-memory index per unlocked snapshot. The field reader keeps this independent
 * of both Compose and Android JSON, so the same code runs in ordinary JVM tests.
 */
public final class AccountIndex<T> {
    private static final Pattern WORDS = Pattern.compile("[\\s\\p{Z}]+");
    private static final Pattern TAGS = Pattern.compile("[、/|;；,，\\s\\p{Z}]+");
    private static final Pattern DOMAIN = Pattern.compile("[\\p{L}\\p{N}._-]+");
    private static final Pattern PHONE = Pattern.compile("[0-9]{11}");

    public static final class Row<T> {
        public final T entry;
        public final String id, site, alias, maskedAccount, folder, folderId;
        private String hint;
        private final String siteKey;
        private int siteCount = 1, ordinal, similarCount;
        private final String searchText, priority;
        private final boolean pinned, favorite;

        private Row(T item, Map<String, String> folders, BiFunction<T, String, String> field) {
            entry = item;
            id = field.apply(item, "id");
            site = field.apply(item, "site").trim();
            siteKey = normalize(site).trim();
            alias = field.apply(item, "alias").trim();
            String tags = field.apply(item, "tags");
            String firstTag = "";
            if (alias.isEmpty()) {
                for (String tag : TAGS.split(tags, 3)) {
                    if (!tag.isEmpty()) { firstTag = "#" + tag; break; }
                }
            }
            hint = alias.isEmpty() ? firstTag : alias;
            folderId = field.apply(item, "folderId");
            folder = folders.getOrDefault(folderId, "未分组");
            String account = field.apply(item, "account");
            maskedAccount = mask(account);
            pinned = Boolean.parseBoolean(field.apply(item, "pinned"));
            favorite = Boolean.parseBoolean(field.apply(item, "favorite"));
            String color = field.apply(item, "priority");
            priority = color.isEmpty() ? "green" : color;
            searchText = normalize(String.join("\n", site, alias, account, folder,
                    tags, field.apply(item, "url")));
        }

        public int siteCount() { return siteCount; }
        public String getHint() { return hint; }
        public String distinction() {
            return similarCount > 1 ? "同名 " + ordinal + "/" + similarCount : "";
        }
        private List<String> visibleKey() {
            return java.util.Arrays.asList(siteKey, normalize(hint), normalize(maskedAccount), normalize(folder));
        }
        private boolean matches(String[] words, BiFunction<T, String, String> field, boolean includeNotes) {
            // Never retain an extra copy of free-form notes. Never request password.
            String note = null;
            for (String word : words) {
                if (searchText.contains(word)) continue;
                if (!includeNotes) return false;
                if (note == null) note = normalize(field.apply(entry, "notes"));
                if (!note.contains(word)) return false;
            }
            return true;
        }
    }

    private final List<Row<T>> rows;
    private final Map<String, Row<T>> byId = new HashMap<>();
    private final Map<String, List<Row<T>>> sites = new HashMap<>();
    private final Map<String, Integer> counts = new HashMap<>();
    private final BiFunction<T, String, String> field;

    public AccountIndex(List<T> entries, Map<String, String> folders, BiFunction<T, String, String> field) {
        this.field = field;
        List<Row<T>> sorted = new ArrayList<>(entries.size());
        for (T entry : entries) {
            Row<T> row = new Row<>(entry, folders, field);
            sorted.add(row);
            counts.merge(row.folderId, 1, Integer::sum);
        }
        sorted.sort(Comparator.comparing((Row<T> row) -> !row.pinned)
            .thenComparing(row -> !row.favorite)
            .thenComparing(row -> row.site, String.CASE_INSENSITIVE_ORDER)
            .thenComparing(row -> row.alias, String.CASE_INSENSITIVE_ORDER)
            .thenComparing(row -> row.maskedAccount)
            .thenComparing(row -> row.id));
        // A site picker is independent of the current folder, query and sort.
        for (Row<T> row : sorted) {
            byId.put(row.id, row);
            if (!row.siteKey.isEmpty()) sites.computeIfAbsent(row.siteKey, ignored -> new ArrayList<>()).add(row);
        }
        for (List<Row<T>> peers : sites.values()) {
            if (peers.size() > 1) distinguish(peers);
        }
        rows = Collections.unmodifiableList(sorted);
    }

    private void distinguish(List<Row<T>> peers) {
        Map<String, Integer> frequencies = new HashMap<>();
        Map<String, Map<String, String>> tags = new HashMap<>();
        for (Row<T> row : peers) {
            row.siteCount = peers.size();
            String source = field.apply(row.entry, "tags");
            if (source.isEmpty()) continue;
            Map<String, String> labels = tags.computeIfAbsent(source, raw -> {
                Map<String, String> unique = new LinkedHashMap<>();
                for (String tag : TAGS.split(raw)) if (!tag.isEmpty()) unique.putIfAbsent(normalize(tag), tag);
                return unique;
            });
            for (String tag : labels.keySet()) frequencies.merge(tag, 1, Integer::sum);
        }
        Map<List<String>, List<Row<T>>> collisions = new HashMap<>();
        for (Row<T> row : peers) {
            if (row.alias.isEmpty() && !row.hint.isEmpty()) {
                int best = Integer.MAX_VALUE;
                for (Map.Entry<String, String> tag : tags.get(field.apply(row.entry, "tags")).entrySet()) {
                    int count = frequencies.get(tag.getKey());
                    if (count < best) {
                        row.hint = "#" + tag.getValue();
                        best = count;
                    }
                }
            }
            collisions.computeIfAbsent(row.visibleKey(), ignored -> new ArrayList<>()).add(row);
        }
        for (List<Row<T>> matches : collisions.values()) {
            if (matches.size() < 2) continue;
            // Changing a pin or a favorite must not renumber look-alike accounts.
            matches.sort(Comparator.comparing(row -> row.id));
            for (int i = 0; i < matches.size(); i++) {
                Row<T> row = matches.get(i);
                row.ordinal = i + 1;
                row.similarCount = matches.size();
            }
        }
    }

    public Row<T> row(String id) { return byId.get(id); }

    public List<Row<T>> sameSite(String id, String query) {
        Row<T> selected = byId.get(id);
        if (selected == null || selected.siteKey.isEmpty()) return Collections.emptyList();
        List<Row<T>> peers = sites.get(selected.siteKey);
        String normalized = normalize(query).trim();
        if (normalized.isEmpty()) return Collections.unmodifiableList(peers);
        String[] words = WORDS.split(normalized);
        List<Row<T>> result = new ArrayList<>();
        for (Row<T> row : peers) if (row.matches(words, field, false)) result.add(row);
        return result;
    }

    public int count(String folderId) { return counts.getOrDefault(folderId, 0); }

    public List<Row<T>> find(String query, String folderId, String priority, boolean favoritesOnly) {
        return find(query, folderId, priority, favoritesOnly, false, false);
    }

    public List<Row<T>> find(String query, String folderId, String priority, boolean favoritesOnly,
                             boolean multipleOnly, boolean missingAlias) {
        String normalized = normalize(query).trim();
        if (normalized.isEmpty() && folderId.isEmpty() && priority.isEmpty() && !favoritesOnly && !multipleOnly && !missingAlias) return rows;
        String[] words = normalized.isEmpty() ? new String[0] : WORDS.split(normalized);
        List<Row<T>> result = new ArrayList<>();
        for (Row<T> row : rows) {
            if (!folderId.isEmpty() && !folderId.equals(row.folderId)) continue;
            if (!priority.isEmpty() && !priority.equals(row.priority)) continue;
            if (favoritesOnly && !row.favorite) continue;
            if (multipleOnly && row.siteCount < 2) continue;
            if (missingAlias && !row.alias.isEmpty()) continue;
            if (row.matches(words, field, true)) result.add(row);
        }
        return result;
    }

    private static String normalize(String value) {
        return Normalizer.normalize(value, Normalizer.Form.NFKC).toLowerCase(Locale.ROOT);
    }

    public static String mask(String account) {
        String value = account.trim();
        if (value.isEmpty()) return "";
        // A URL pasted as a login is not an email. Never expose its path or query.
        if (value.indexOf('/') >= 0 || value.indexOf('?') >= 0 || value.indexOf('#') >= 0) return "•••";
        int at = value.indexOf('@');
        boolean email = at > 0 && at < value.length() - 1 && value.lastIndexOf('@') == at
                && !WORDS.matcher(value).find() && DOMAIN.matcher(value.substring(at + 1)).matches();
        if (at >= 0 && !email) return "•••";
        String user = email ? value.substring(0, at) : value;
        String suffix = email ? value.substring(at) : "";
        if (PHONE.matcher(user).matches()) return user.substring(0, 3) + "••••" + user.substring(7) + suffix;
        int length = user.codePointCount(0, user.length());
        int left = length <= 4 ? 0 : length <= 6 ? 1 : 2;
        int right = length <= 2 ? 0 : length <= 6 ? 1 : 2;
        return user.substring(0, user.offsetByCodePoints(0, left)) + "•••"
            + user.substring(user.offsetByCodePoints(user.length(), -right)) + suffix;
    }
}
