package com.coco.dense

import org.junit.Test

class AccountIndexTest {
    @Test fun masksPreserveOnlyHints() = AccountIndexChecks.masks()
    @Test fun indexRespectsFieldsAndFilters() = AccountIndexChecks.queries()
    @Test fun oldRowsPreferDistinctTags() = AccountIndexChecks.legacyRows()
    @Test fun sameSiteSearchIsIndependentOfFoldersAndDoesNotMatchOtherSites() = AccountIndexChecks.sitePicker()
    @Test fun lookalikeNumbersSurvivePinsFavoritesAndFilters() = AccountIndexChecks.stableNumbers()
    @Test fun largeListHasExactResults() = AccountIndexChecks.largeList()
}
