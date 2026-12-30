package hu.bme.dsk.support

import org.hamcrest.Matcher
import org.hamcrest.Matchers.equalTo

/** For JSON paths that select several values. */
fun <T> exactly(vararg values: T): Matcher<List<T>> = equalTo(values.toList())
