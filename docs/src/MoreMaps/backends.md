
```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using Dagger       # Need to load Dagger to trigger the extension
using OhMyThreads  # Need to load OhMyThreads to trigger the extension
using Polyester    # Need to load Polyester to trigger the extension
using MoreMaps
```

# Execution Backends

`MoreMaps.jl` provides multiple execution backends to suit different computational needs, from simple sequential execution to distributed computing across multiple machines.

All backends are subtypes of `MoreMaps.Backend` and are interchangeable: pass an instance to a `Chart`, as in `Chart(Threaded())`. A bare type is taken as the leaf type, so mapping with `Chart(Threaded)` throws "Leaf type Threaded not found". `Sequential`, `Threaded`, `Asyncmap` and `Pmap` ship with `MoreMaps`; `OhMyThreaded`, `Polyestered` and `Daggermap` are provided by package extensions and become available once `OhMyThreads.jl`, `Polyester.jl` or `Dagger.jl` is loaded, respectively. Without the package, `map` throws "No map method defined for Chart type ...".

## Choosing a backend

| Backend | Requires | Overhead per element\* | Use when |
|----|----|----|----|
| `Sequential` | — | ~0.2 µs | Default; small or fast maps, debugging, deterministic execution order |
| `Threaded` | `julia -t auto` | ~4 µs | CPU-bound elements on one machine, of even or uneven cost: `Threads.@threads`, with each free thread taking the next element (Julia 1.11 and later) |
| `OhMyThreaded` | OhMyThreads.jl, `julia -t auto` | ~0.2 µs | Many cheap elements of similar cost: by default, each thread gets one block of consecutive elements. For uneven cost, use `OhMyThreaded(; scheduler = :greedy)` |
| `Polyestered` | Polyester.jl, `julia -t auto` | ~1 µs | Many cheap elements of similar cost, when you need no progress logger. Supports only `NoProgress` and `Monitor` (Polyester tasks must not yield) |
| `Asyncmap` | — | ~5 µs | IO-bound elements (file loading, network): tasks overlap while waiting. No gain for CPU-bound work |
| `Pmap` | `addprocs` | ~100 µs | Expensive elements (more than ~10 ms each) across processes; below that, serialization dominates |
| `Daggermap` | Dagger.jl; `julia -t auto` or `addprocs` | ~3 µs (batched) | Heterogeneous or multi-node resources; per-task scheduler options (`scope`, `occupancy`) via `Daggermap(; kwargs...)` |

\*Scheduling and writeback floor for a trivial `f`, measured by `benchmark/backend_benchmark.jl` in the MoreMaps repository (Julia 1.12, 20 threads, 4 workers); re-run that script on your own machine for local numbers.

For elements that take only a few nanoseconds, such as `sqrt` of a number, plain `map(f, x)` or broadcasting is faster than every backend here, `Sequential` included.

:::tabs

== Sequential

```@docs; canonical=false
MoreMaps.Sequential
```

== Threaded

```@docs; canonical=false
MoreMaps.Threaded
```

== OhMyThreaded

`OhMyThreaded` is provided by a package extension and becomes available as soon as `OhMyThreads.jl` is loaded.

By default, the elements are divided into one consecutive block per thread, so a thread with cheap elements finishes early and waits. If the cost of the elements is uneven, use `OhMyThreaded(; scheduler = :greedy)`, where each free thread takes the next element, as in `Threaded()`.

```@docs; canonical=false
MoreMaps.OhMyThreaded
```

== Polyestered

`Polyestered` is provided by a package extension and becomes available as soon as `Polyester.jl` is loaded.

```@docs; canonical=false
MoreMaps.Polyestered
```

== Asyncmap

```@docs; canonical=false
MoreMaps.Asyncmap
```

== Pmap

```@docs; canonical=false
MoreMaps.Pmap
```

== Daggermap

`Daggermap` is provided by a package extension and becomes available as soon as `Dagger.jl` is loaded.

By default, the elements are divided into about four batches per process, whatever the number of threads, so a single process works on at most four elements at once. Set the batch size yourself there, for example `Daggermap(; batchsize = 1)` for expensive elements.

With worker processes, load both packages on them first: `@everywhere using MoreMaps, Dagger`.

```@docs; canonical=false
MoreMaps.Daggermap
```

:::
