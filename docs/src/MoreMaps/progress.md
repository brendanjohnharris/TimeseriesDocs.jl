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

Pass a progress logger to `Chart` or directly to `map`. Here `LogLogger(4)` reports
progress after every fifth call.

```@example MoreMaps
using MoreMaps
f(x) = (sleep(0.1); x^2)             # a slow function
map(f, Chart(LogLogger(4)), 1:20)    # same as map(f, LogLogger(4), 1:20)
nothing # hide
```

Give concurrent maps separate loggers to avoid hangs and separate work buffers to avoid
incorrect results. [`Polyestered`](backends.md#Polyestered) accepts only `NoProgress()`
and `Monitor()`.

## Messages and progress bars

### LogLogger

`LogLogger` and `ProgressLogger` sample the completed elements by index, so a parallel
map can report `40 / 40` while earlier elements are still running. Use `LogLogger(0)` or
`ProgressLogger(0)` to count every element.

```@docs; canonical=false
MoreMaps.LogLogger
```

### ProgressLogger

Load `ProgressLogging` before calling `ProgressLogger()` to display progress in VS Code,
Pluto, or `TerminalLoggers`.

```@docs; canonical=false
MoreMaps.ProgressLogger
```

### TermLogger

Load `Term` before calling `TermLogger()` for a terminal progress bar. Without the
corresponding package, both `TermLogger()` and `ProgressLogger()` raise a `MethodError`.

```@docs; canonical=false
MoreMaps.TermLogger
```

## Time and memory

`Monitor()` records elapsed time, allocations, and time spent in garbage collection.
To print messages as well, combine `Monitor` and `LogLogger` in a `CompositeLogger`.

```@example MoreMaps
M = Monitor()
C = Chart(Threaded(), CompositeLogger(M, LogLogger(2)))
map(x -> sum(sin, 1:x), C, 1:2000)
M
```

```@example MoreMaps
M.time, M.n, M.backend
```

Measurement starts after [expanding the inputs](expansion.md) and allocating the output.
For distributed maps, the allocation and garbage collection statistics cover only the
process that called `map`.

```@docs; canonical=false
MoreMaps.Monitor
```

## Results as they arrive

### QualityLogger

Each block represents one result in order of completion. Here the color ranges from black
(all ten values are `NaN`) to blue (none are `NaN`).

```@example MoreMaps
g(n) = (sleep(0.03); [fill(NaN, n); ones(10 - n)])    # n of 10 are NaN
map(g, QualityLogger(), repeat(0:10, 6))
nothing # hide
```

The default score also detects `NaN` in complex numbers and quantities with units.
For a different criterion, pass `quality = f`, where `f(y)` returns a `Bool` or a number
between 0 and 1 for result `y`.

```@docs; canonical=false
MoreMaps.QualityLogger
```

### CallbackLogger

To save results as they arrive, use `CallbackLogger(f)`. In `f(info)`, write `info.y`
at index `info.i`. For nested arrays, `info.i` indexes the [leaves](leaf.md).

Test `f` on a short input first. An exception stops the logging task, so the map
can hang if more than about 256 results remain. Otherwise the map raises
a `TaskFailedException`.

```@docs; canonical=false
MoreMaps.CallbackLogger
```

## CompositeLogger

```@docs; canonical=false
MoreMaps.CompositeLogger
```

## NoProgress

```@docs; canonical=false
MoreMaps.NoProgress
```
