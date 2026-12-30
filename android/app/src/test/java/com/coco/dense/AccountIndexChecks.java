package com.coco.dense;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

/** Synthetic test data only. Runs both in Gradle and a stand-alone JDK. */
public final class AccountIndexChecks {
    private static void expect(Object expected, Object actual) {
        if (!expected.equals(actual)) throw new AssertionError("expected " + expected + " but got " + actual);
    }

    public static void masks() {
        expect("", AccountIndex.mask("  "));
        expect("•••", AccountIndex.mask("王"));
        expect("•••@example.com", AccountIndex.mask(" ab@example.com "));
        expect("•••c", AccountIndex.mask("abc"));
        expect("•••d", AccountIndex.mask("abcd"));
        expect("a•••e", AccountIndex.mask("abcde"));
        expect("a•••f", AccountIndex.mask("abcdef"));
        expect("ab•••fg", AccountIndex.mask("abcdefg"));
        expect("co•••63@example.com", AccountIndex.mask("cocorelease63@example.com"));
        expect("138••••5678", AccountIndex.mask("13812345678"));
        expect("🧭•••🪴", AccountIndex.mask("🧭cde🪴"));
        expect("•••", AccountIndex.mask("ab@x@cd"));
        expect("•••", AccountIndex.mask("https://user@example.com/private?token=test"));
        expect("•••", AccountIndex.mask("example.com/private"));
        expect("•••", AccountIndex.mask("user@example.com?token=test"));
        expect("•••", AccountIndex.mask("user@example.com:443"));
        expect("•••", AccountIndex.mask("@example.com"));
        expect("te•••28@示例.公司", AccountIndex.mask("teamabc28@示例.公司"));
    }

    public static void queries() {
        List<Map<String,String>> accounts = List.of(
            Map.of("id","1","site","GitHub","alias","测试环境","account","cocotest51@example.com","folderId","team","tags","代码仓库","favorite","true"),
            Map.of("id","2","site","GitHub","alias","正式发布","account","cocorelease63@example.com","folderId","team","priority","red","notes","预留说明"),
            Map.of("id","3","site","GitHub","alias","个人开源","folderId","home","pinned","true","url","https://example.org"),
            Map.of("id","4","site","传统格式","account","old","password","do-not-index"));
        int[] reads = {0};
        AccountIndex<Map<String,String>> index = new AccountIndex<>(accounts, Map.of("team","工作项目","home","个人常用"), (item,key) -> {
            if ("password".equals(key)) throw new AssertionError("must not index a password");
            if ("notes".equals(key)) ++reads[0];
            return item.getOrDefault(key,"");
        });
        expect(0, reads[0]);
        expect(2, index.count("team"));
        expect(0, index.count("missing"));
        expect(4, index.find("", "", "", false).size());
        expect("3", index.find("", "", "", false).get(0).id);
        expect("1", index.find("", "", "", false).get(1).id);
        expect(3, index.find("ＧＩＴＨＵＢ", "", "", false).size());
        expect(1, index.find("  github   发布　63 工作 ", "", "", false).size());
        expect("2", index.find("发布", "team", "red", false).get(0).id);
        expect(0, index.find("发布", "home", "red", false).size());
        expect(0, index.find("发布", "team", "red", true).size());
        expect(1, index.find("代码 仓库", "", "green", true).size());
        expect(1, index.find("github 说明", "", "", false).size());
        expect(1, index.find("EXAMPLE.ORG", "", "", false).size());
        expect(1, index.find("未分组", "", "", false).size());
        expect(0, index.find("do-not-index", "", "", false).size());
    }

    public static void legacyRows() {
        List<Map<String, String>> items = List.of(
            Map.of("id","1","site","GitHub","account","aa","tags","，发布、系统"),
            Map.of("id","2","site","ＧＩＴＨＵＢ","account","bb","tags","发布  内部"),
            Map.of("id","3","site","github","alias","团队","tags","忽略"),
            Map.of("id","4","site","单例"));
        AccountIndex<Map<String, String>> index = new AccountIndex<>(items, Map.of(),
            (item,key) -> item.getOrDefault(key,""));
        List<AccountIndex.Row<Map<String, String>>> rows = index.find("", "", "", false, true, true);
        expect(2, rows.size());
        expect(3, rows.get(0).siteCount());
        expect("#系统", index.row("1").getHint());
        expect("#内部", index.row("2").getHint());
        expect("", rows.get(0).distinction());
        expect("团队", index.find("团队", "", "", false).get(0).getHint());
        expect(3, index.find("", "", "", false, false, true).size());
        expect(3, index.find("", "", "", false, true, false).size());
    }

    public static void sitePicker() {
        List<Map<String, String>> items = List.of(
            Map.of("id","a","site","GitHub","account","aa","tags","发布,服务,服务","folderId","team"),
            Map.of("id","b","site"," ＧＩＴＨＵＢ　","account","bb","tags","发布  内部","folderId","home","notes","站内不查备注","password","secret-only"),
            Map.of("id","c","site","github enterprise","alias","内部","notes","GitHub"),
            Map.of("id","d","site",""),
            Map.of("id","e","site","　"));
        AccountIndex<Map<String, String>> index = new AccountIndex<>(items, Map.of("team","工作","home","个人"),
            (item,key) -> {
                if ("password".equals(key)) throw new AssertionError("never search passwords");
                return item.getOrDefault(key,"");
            });
        expect(2, index.sameSite("a", "").size());
        expect("#服务", index.row("a").getHint());
        expect("b", index.sameSite("a","个人 内部").get(0).id);
        expect(0, index.sameSite("a","enterprise").size());
        expect(0, index.sameSite("a","站内不查备注").size());
        expect(0, index.sameSite("a","secret-only").size());
        expect("b", index.find("站内不查备注", "", "", false).get(0).id);
        expect(0, index.sameSite("d","").size());
        expect(0, index.sameSite("unknown","").size());
        expect(2, index.find("", "", "", false, true, false).size());
    }

    public static void stableNumbers() {
        for (String key : List.of("favorite", "pinned", "unused")) {
            List<Map<String, String>> items = List.of(
                Map.of("id","2","site","GitHub","account","bb","tags","发布",key,"true"),
                Map.of("id","1","site","Github","account","aa","tags","发布"));
            AccountIndex<Map<String, String>> index = new AccountIndex<>(items, Map.of(),
                (item,field) -> item.getOrDefault(field,""));
            expect("同名 1/2", index.row("1").distinction());
            expect("同名 2/2", index.find("bb", "", "", false).get(0).distinction());
            expect("同名 1/2", index.sameSite("2", "aa").get(0).distinction());
        }
    }

    public static void largeList() {
        List<Map<String,String>> sample = new ArrayList<>();
        for (int i = 0; i < 10000; ++i) {
            sample.add(Map.of("id", Integer.toString(i), "site", "站点" + (i % 100),
                "alias", "账号" + i, "account", "team" + i + "@example.com", "folderId", "qa"));
        }
        AccountIndex<Map<String,String>> index = new AccountIndex<>(sample, Map.of("qa","测试"),
                (item,key) -> item.getOrDefault(key,""));
        expect(10000, index.count("qa"));
        expect(100, index.sameSite("99", "").size());
        expect("9999", index.sameSite("99", "账号9999").get(0).id);
        expect(1, index.find("站点99 账号9999", "", "", false).size());
        long[] timings = new long[51];
        for (int i = -8; i < timings.length; i++) {
            long start = System.nanoTime();
            expect(1, index.find("测试 账号" + (9200 + i), "", "", false).size());
            if (i >= 0) timings[i] = System.nanoTime() - start;
        }
        Arrays.sort(timings);
        System.out.printf("10k synthetic records, warmed query median %.2f ms, p95 %.2f ms%n",
                timings[25] / 1e6, timings[48] / 1e6);
    }

    public static void main(String[] args) {
        masks();
        queries();
        legacyRows();
        sitePicker();
        stableNumbers();
        largeList();
        System.out.println("AccountIndex checks passed");
    }
}
