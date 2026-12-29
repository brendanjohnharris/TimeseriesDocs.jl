```@meta
CurrentModule = MoreMaps
```

```@setup MoreMaps
using Dagger       # Need to load Dagger to trigger the extension
using OhMyThreads  # Need to load OhMyThreads to trigger the extension
using Polyester    # Need to load Polyester to trigger the extension
using MoreMaps
```

# Backends

Pass a backend to `Chart` to choose how `map` schedules the calls to your function.

```@example MoreMaps
using MoreMaps
C = Chart(Threaded())    # on several threads
map(x -> x^2, C, 1:5)
```

`Chart(Threaded)` sets the [leaf type](leaf.md) to `Threaded`, so the call to `map`
above would fail with “Leaf type Threaded not found”.

## Choosing a backend

| Backend | Use | Requires | Overhead per element |
|:---|:---|:---|:---|
| [`Sequential`](#Sequential) | Small maps, debugging, or order-dependent calls | none | 0.2 µs |
| [`Threaded`](#Threaded) | Computations of uneven duration | threads | 4 µs |
| [`OhMyThreaded`](#OhMyThreaded) | Many short computations of similar duration | `OhMyThreads`, threads | 0.2 µs |
| [`Polyestered`](#Polyestered) | Short computations without progress messages | `Polyester`, threads | 1 µs |
| [`Asyncmap`](#Asyncmap) | File or network access | none | 5 µs |
| [`Pmap`](#Pmap) | Long computations across processes | workers | 100 µs |
| [`Daggermap`](#Daggermap) | Multiple machines or different kinds of hardware | `Dagger` with threads or workers | 3 µs in batches |

The overheads are approximate minimum times to schedule a call and store the result for
a [trivial function](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/benchmark/backend_benchmark.jl)
on Julia 1.12 with 20 threads and 4 workers. For operations taking a few nanoseconds,
such as `sqrt` on a number, use `map(f, x)` or `f.(x)`.

Load the indicated package before calling `map`, or the call fails with
“No map method defined for Chart type ...”.

## Several threads

Start Julia with `julia -t auto`. The threads share the memory of one process.

### Threaded

On Julia 1.11 or later, `Threaded()` uses `Threads.@threads :greedy`, so each free thread
takes the next element.

```@docs; canonical=false
MoreMaps.Threaded
```

### OhMyThreaded

By default, `OhMyThreaded()` divides the input into consecutive blocks, at most one per
thread. If the blocks take different times, use the same scheduler as `Threaded()`.

```julia
using OhMyThreads
C = Chart(OhMyThreaded(; scheduler = :greedy))
```

```@docs; canonical=false
MoreMaps.OhMyThreaded
```

### Polyestered

`Polyester` tasks must run without yielding. Only `NoProgress()` and
[`Monitor()`](progress.md#Time-and-memory) work with `Polyestered()`.

```@docs; canonical=false
MoreMaps.Polyestered
```

## Asyncmap

```@docs; canonical=false
MoreMaps.Asyncmap
```

## Several processes

Start worker processes with `addprocs` from `Distributed`. For short calls, sending the
arguments and results between processes can take longer than the calculation.

### Pmap

Load `MoreMaps` and the mapped function on every worker with `@everywhere`.
Use `Pmap()` for calls taking more than about 10 ms each to limit the relative cost
of serializing the data.

```@docs; canonical=false
MoreMaps.Pmap
```

### Daggermap

On multiple processes, load both packages with `@everywhere using MoreMaps, Dagger`.
`Daggermap` schedules about four batches per process by default, regardless of the number
of threads. To use more than four threads in a single process for slow calls, try
`Daggermap(; batchsize = 1)`. Options such as `scope` and `occupancy` apply to each batch.

```@docs; canonical=false
MoreMaps.Daggermap
```

## Sequential

```@docs; canonical=false
MoreMaps.Sequential
```
