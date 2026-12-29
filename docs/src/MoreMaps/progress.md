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

A progress logger receives an update as each call to the mapped function finishes.
For a sequential map over 20 elements, `LogLogger(4)` prints an initial message and an update every five elements.

```@example MoreMaps
using MoreMaps
f(x) = (sleep(0.1); x^2)
map(f, LogLogger(4), 1:20)
nothing # hide
```

The times in parentheses give the elapsed time and the estimated total duration.

!!! warning
    Use a separate logger for each concurrent map. Sharing a logger can cause the maps to hang.
    If the mapped function writes to a temporary array, give each map its own array, since simultaneous writes can change the results.

## Messages and progress bars

### LogLogger

`LogLogger` selects the calls to report by index. In the example, the indices are 5, 10, 15, and 20.
With a [parallel backend](backends.md), these four calls can finish before some of the others.
The display can then read `20 / 20` while the map is still running.
Use `LogLogger(0)` to count every result.

```@docs; canonical=false
MoreMaps.LogLogger
```

### ProgressLogger

Load `ProgressLogging` for progress bars in VS Code or Pluto.
As with `LogLogger`, pass `0` to count every result.

```@docs; canonical=false
MoreMaps.ProgressLogger
```

### TermLogger

For a terminal progress bar, load `Term` and use `TermLogger()`.
Constructing either logger without the corresponding package gives a `MethodError`.

```@docs; canonical=false
MoreMaps.TermLogger
```

## Time and memory

`Monitor()` records elapsed time, memory allocations, and time spent in garbage collection.
To print messages during the same map, combine the monitor with `LogLogger` in a [`CompositeLogger`](#CompositeLogger).

```@example MoreMaps
M = Monitor()
C = Chart(Threaded(), CompositeLogger(M, LogLogger(2)))
map(x -> sum(sin, 1:x), C, 1:2000)
M
```

The fields of `M` hold the measurements for the most recent map.

```@example MoreMaps
M.time, M.n, M.backend
```

Timing starts after [expanding the inputs](expansion.md) and allocating the result.
For distributed maps, the allocation and garbage collection statistics cover only the process that called `map`.

```@docs; canonical=false
MoreMaps.Monitor
```

## Results as they arrive

### QualityLogger

`QualityLogger` displays a colored block for each result in order of completion.
Here the fraction of `NaN` values in each vector increases from zero to one, then the sequence repeats.

```@example MoreMaps
g(n) = (sleep(0.03); [fill(NaN, n); ones(10 - n)])
map(g, QualityLogger(), repeat(0:10, 6))
nothing # hide
```

Blue indicates a vector with no `NaN` values and black a vector of ten `NaN`s.
For a different criterion, pass `quality = f`, where `f(y)` returns a `Bool` or a score between 0 and 1 for result `y`.

```@docs; canonical=false
MoreMaps.QualityLogger
```

### CallbackLogger

To save each result as it arrives, pass a function to `CallbackLogger`.
The logger calls your function with one argument, `info`. The fields `info.y` and `info.i` give the result and its index.
For [nested arrays](leaf.md), the index counts leaves.

!!! warning
    Test the callback on a short input first. An exception stops the logging task, which reads the results from a queue.
    If the remaining results fill the queue, the map can hang. Otherwise the map raises a `TaskFailedException`.

```@docs; canonical=false
MoreMaps.CallbackLogger
```

### CompositeLogger

```@docs; canonical=false
MoreMaps.CompositeLogger
```

### NoProgress

```@docs; canonical=false
MoreMaps.NoProgress
```
