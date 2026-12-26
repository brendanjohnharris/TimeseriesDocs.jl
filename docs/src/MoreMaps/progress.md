```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger             # Need to load Dagger to trigger the extension
using ProgressLogging    # Need to load ProgressLogging to trigger the extension
using Term               # Need to load Term to trigger the extension
```

# Progress and monitoring

A progress logger shows how far a map is while it runs: with messages, with a progress bar, or through a
function of your own. Pass the logger to a `Chart`, which holds the settings of the map, or directly to
`map`:

```@example MoreMaps
using MoreMaps
f(x) = (sleep(0.1); x^2)             # a slow function
map(f, Chart(LogLogger(4)), 1:20)    # same as map(f, LogLogger(4), 1:20)
nothing # hide
```

Each message gives the number of elements done, the elapsed time, and the estimated total time.

## Choosing a logger

| Task | Logger | Needs |
|:---|:---|:---|
| Print messages | [`LogLogger`](#LogLogger) | none |
| Show the progress in VS Code or Pluto | [`ProgressLogger`](#ProgressLogger) | `ProgressLogging` |
| Draw a progress bar in the terminal | [`TermLogger`](#TermLogger) | `Term` |
| Record the time and memory of a map | [`Monitor`](#Time-and-memory) | none |
| Watch for `NaN`s in the results | [`QualityLogger`](#QualityLogger) | none |
| Call your own function for each result | [`CallbackLogger`](#CallbackLogger) | none |
| Use several loggers at once | [`CompositeLogger`](#CompositeLogger) | none |
| Report nothing | [`NoProgress`](#NoProgress), the default | none |

- If a logger needs a package, load the package with `using`. Otherwise, calling the logger, as in
  `TermLogger()`, throws a `MethodError`.
- Give concurrent maps, such as those inside an [`Asyncmap`](backends.md#Asyncmap), separate loggers
  to avoid hangs and separate work buffers to avoid wrong results.
- If you use the backend [`Polyestered()`](backends.md#Polyestered), only `Monitor()` and `NoProgress()`
  are accepted. Every other logger yields when it reports, that is, pauses to let other tasks run, which
  `Polyester` does not allow.

## Messages and progress bars

### LogLogger

`LogLogger(nlogs)` prints about `nlogs` messages (10 by default) with `@info`, such as
`Progress: 20 / 100 (2s / 10s)`.

If you use a parallel backend, the count can run ahead. `LogLogger` infers the count from the positions of
the finished elements, so a message can say `40 / 40` while slower elements are still running.
`LogLogger(0)` counts every element instead, and prints a message for each.

```@docs; canonical=false
MoreMaps.LogLogger
```

### ProgressLogger

`ProgressLogger()` reports to `ProgressLogging`, whose events are displayed by VS Code, Pluto, and
`TerminalLoggers`.

If you use a parallel backend, the count can run ahead, as with `LogLogger`. `ProgressLogger(0)` counts
every element instead.

```@docs; canonical=false
MoreMaps.ProgressLogger
```

### TermLogger

`TermLogger()` draws a progress bar from `Term` in the terminal.

```@docs; canonical=false
MoreMaps.TermLogger
```

## Time and memory

`Monitor()` records the wall time, the allocations, and the garbage-collection (GC) time of a map. Wall
time is the real time that passes, and garbage collection frees memory that is no longer used.

A `Monitor` takes the place of the logger. If you also want messages, combine the two in a
[`CompositeLogger`](#CompositeLogger):

```@example MoreMaps
M = Monitor()
C = Chart(Threaded(), CompositeLogger(M, LogLogger(2)))
map(x -> sum(sin, 1:x), C, 1:2000)
M
```

Each value is also a field of `M`, for example the time in seconds, the number of elements, and the
backend:

```@example MoreMaps
M.time, M.n, M.backend
```

- `Monitor` adds no work per element. The clock and the GC counters are read twice, once before the
  first element and once after the last.
- The [expansion](expansion.md) of the inputs and the creation of the output array are not included.
- If the backend is distributed, the allocation counters cover only the driver process, that is, the
  process in which you call `map`.

```@docs; canonical=false
MoreMaps.Monitor
```

## Results as they arrive

### QualityLogger

`QualityLogger()` prints rows of colored blocks, one block per element, in order of completion. The color
shows a score, from black (0) to blue (1). By default, the score is the fraction of the result that is
not `NaN`:

```@example MoreMaps
g(n) = (sleep(0.03); [fill(NaN, n); ones(10 - n)])    # n of 10 are NaN
map(g, QualityLogger(), repeat(0:10, 6))
nothing # hide
```

- The default score applies to all numbers, including complex numbers and quantities with units.
  Arrays and tuples get the mean score of their elements. Other results score 1.
- To set your own score, pass `quality = f`, where `f(y)` takes a result `y` and returns a `Bool` or a
  number from 0 to 1.

```@docs; canonical=false
MoreMaps.QualityLogger
```

### CallbackLogger

`CallbackLogger(f)` calls your function `f` once per completed element, for example to save each result
as soon as it is ready. The function receives one argument, a named tuple
`(; i, done, total, y, elapsed)`, where `i` is the position of the element and `y` is its value. In nested
arrays, `i` is the position of the [leaf](leaf.md), the part that the mapped function receives.

The function must not throw an error. If it does while more than about 256 elements remain, the map
never returns. With fewer, the map throws a `TaskFailedException`. Try the function on a short input
first.

```@docs; canonical=false
MoreMaps.CallbackLogger
```

## Several loggers, or none

### CompositeLogger

`CompositeLogger` combines several loggers, and forwards every event to each, as in
`CompositeLogger(Monitor(), LogLogger())`.

```@docs; canonical=false
MoreMaps.CompositeLogger
```

### NoProgress

`NoProgress()` is the default, and reports nothing.

```@docs; canonical=false
MoreMaps.NoProgress
```
