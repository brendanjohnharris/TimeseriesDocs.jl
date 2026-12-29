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

If you want to see how far a map has progressed, pass a logger to `map`.
Let's use `sleep` to give us time to read the messages.

```@example MoreMaps
using MoreMaps
f(x) = (sleep(0.1); x^2)
map(f, LogLogger(4), 1:20)
nothing # hide
```

After the initial message we get an update every five elements.
The first time in parentheses tells us how long we've waited and the second estimates the total time.

!!! warning
    Give maps running at the same time separate loggers and work buffers.
    Sharing a logger can hang the map and sharing a buffer can give you incorrect results.

## Messages and progress bars

### LogLogger

With a [parallel backend](backends.md) the last element may finish first.
Since `LogLogger` uses element indices to decide when to report, you might see `20 / 20` while some calls are still running.
Use `LogLogger(0)` to count and report every result.

```@docs; canonical=false
MoreMaps.LogLogger
```

### ProgressLogger

To see progress in VS Code or Pluto, load `ProgressLogging` and replace `LogLogger(4)` with `ProgressLogger(4)`.
Here too you can pass `0` to count every result.

```@docs; canonical=false
MoreMaps.ProgressLogger
```

### TermLogger

For a progress bar in the terminal, load `Term` and use `TermLogger()`.
Without the corresponding package, constructing either `TermLogger()` or `ProgressLogger()` gives a `MethodError`.

```@docs; canonical=false
MoreMaps.TermLogger
```

## Time and memory

To record the time and memory used by a map, put a `Monitor` in the logger's place.
If you also want messages, you can combine the two with [`CompositeLogger`](#CompositeLogger).

```@example MoreMaps
M = Monitor()
C = Chart(Threaded(), CompositeLogger(M, LogLogger(2)))
map(x -> sum(sin, 1:x), C, 1:2000)
M
```

You can read the measurements from `M` after the map finishes.

```@example MoreMaps
M.time, M.n, M.backend
```

Timing starts after [expanding the inputs](expansion.md) and allocating the output array.

```@docs; canonical=false
MoreMaps.Monitor
```

## Results as they arrive

### QualityLogger

Are some of your calculations returning `NaN`?
`QualityLogger` shows you one colored block per result in the terminal.
Here we repeat the same sequence six times, starting with a vector of ones (blue) and ending with a vector of `NaN`s (black).

```@example MoreMaps
g(n) = (sleep(0.03); [fill(NaN, n); ones(10 - n)])
map(g, QualityLogger(), repeat(0:10, 6))
nothing # hide
```

```@docs; canonical=false
MoreMaps.QualityLogger
```

### CallbackLogger

To save results as they arrive, pass a function to `CallbackLogger`.
For [nested arrays](leaf.md), the index `i` counts leaves.

!!! warning
    Test your callback on a short input first. If it throws, you may get a `TaskFailedException` or the map may hang when the queue fills up.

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

[`Polyestered`](backends.md#Polyestered) only accepts `NoProgress()` and `Monitor()`.
