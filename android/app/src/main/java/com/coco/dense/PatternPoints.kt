package com.coco.dense

import kotlin.math.abs

internal fun appendPatternPoint(current: List<Int>, next: Int): List<Int> {
    if (next !in 0..8 || next in current) return current
    if (current.isEmpty()) return listOf(next)
    val last = current.last()
    val rowSum = last / 3 + next / 3
    val colSum = last % 3 + next % 3
    val crossed = abs(last / 3 - next / 3) == 2 || abs(last % 3 - next % 3) == 2
    val middle = if (crossed && rowSum % 2 == 0 && colSum % 2 == 0) (rowSum / 2) * 3 + colSum / 2 else -1
    return if (middle in 0..8 && middle !in current) current + middle + next else current + next
}
