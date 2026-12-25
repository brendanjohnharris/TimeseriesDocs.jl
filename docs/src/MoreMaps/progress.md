
```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using MoreMaps
using Dagger             # Need to load Dagger to trigger the extension
using ProgressLogging    # Need to load ProgressLogging to trigger the extension
using Term               # Need to load Term to trigger the extension
```

# Progress

`MoreMaps.jl` provides multiple options for tracking the progress of long-running map operations.

All progress loggers are subtypes of `MoreMaps.Progress` and are passed to a `Chart` (or directly to `map`). `LogLogger`, `QualityLogger`, `CallbackLogger`, `CompositeLogger` and `Monitor` ship with `MoreMaps`; `ProgressLogger` and `TermLogger` are provided by package extensions and become available once `ProgressLogging.jl` or `Term.jl` is loaded, respectively. Without the package, constructing the logger throws a `MethodError`.

| Logger | Output |
|---|---|
| `LogLogger` | about `nlogs` (default 10) `@info` messages, such as `Progress: 20 / 100 (2s / 10s)`: elements done, elapsed time, and estimated total time |
| `ProgressLogger` | `ProgressLogging.jl` events, for VS Code, Pluto and `TerminalLoggers` |
| `TermLogger` | a `Term.jl` progress bar |
| `QualityLogger` | rows of colored blocks, one per element in order of completion, from black (score 0) to blue (score 1). By default, the score of a number, an array, or a tuple is the fraction that is not `NaN`, and any other result scores 1; set your own with `quality = f`, where `f(y)` returns a `Bool` or a number from 0 to 1 |
| `CallbackLogger` | calls your function once per completed element with one argument, a named tuple `(; i, done, total, y, elapsed)`, where `i` is the position of the element (of the leaf, in nested data) and `y` the value |
| `CompositeLogger` | forwards every event to several of the above |
| `Monitor` | records the wall time, allocations, and GC time of a map, at no per-element cost. The setup before the first element, such as an expansion, is not included |
| `NoProgress` | nothing; the default |

Every logger except `NoProgress` and `Monitor` yields when it reports, so the `Polyestered` backend accepts only those two. On a parallel backend, `LogLogger` and `ProgressLogger` infer the count from which elements have finished, so they can report `40 / 40` while slower elements are still running. `LogLogger(0)` and `ProgressLogger(0)` count every element instead.

:::tabs

== LogLogger

```@docs; canonical=false
MoreMaps.LogLogger
```

== ProgressLogger

```@docs; canonical=false
MoreMaps.ProgressLogger
```

== TermLogger

```@docs; canonical=false
MoreMaps.TermLogger
```

== QualityLogger

```@docs; canonical=false
MoreMaps.QualityLogger
```

== CallbackLogger

The callback must not throw an error. If it does while more than about 256 elements remain, the map never returns; with fewer, it throws a `TaskFailedException`. Try the callback on a short input first.

```@docs; canonical=false
MoreMaps.CallbackLogger
```

== CompositeLogger

```@docs; canonical=false
MoreMaps.CompositeLogger
```

== NoProgress

```@docs; canonical=false
MoreMaps.NoProgress
```

:::

## Monitoring resource usage

`Monitor` occupies the progress slot and cheaply records each job: two clock and GC snapshots, nothing per element. Combine it with a real logger via `CompositeLogger`.

```@example MoreMaps
M = Monitor()
map(x -> sum(sin, 1:x), Chart(Threaded(), CompositeLogger(M, LogLogger(2))), 1:2000);
M
```

```@example MoreMaps
M.time, M.n, M.backend
```

For distributed backends the allocation counters cover the driver process only.

```@docs; canonical=false
MoreMaps.Monitor
```
