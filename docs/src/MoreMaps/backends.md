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

To run a calculation on several threads, start Julia with `julia -t auto` and use the `Threaded` backend.

```@example MoreMaps
using MoreMaps
f(n) = sum(sin, 1:n)
ns = [100, 100_000, 1000, 10_000]
map(f, Chart(Threaded()), ns)
```

To try another backend, change the argument to [`Chart`](@ref).
Keep the parentheses in `Threaded()`. A bare type like `Threaded` sets the [leaf type](leaf.md), so the example would fail with `Leaf type Threaded not found`.

## Choosing a backend

For short calculations like `sqrt`, scheduling the work can take longer than the calculation itself.
Try ordinary `map` or broadcasting first.
You can compare [timings for all the backends](https://github.com/brendanjohnharris/MoreMaps.jl#backends) or run the [benchmark](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/benchmark/backend_benchmark.jl) on your machine.

!!! info
    If you see `No map method defined for Chart type`, check that you've loaded the package for your backend, e.g. `using Dagger` for `Daggermap`.

### Sequential

If your function depends on the order of the calls, keep the default backend.

```@docs; canonical=false
MoreMaps.Sequential
```

## Several threads

### Threaded

Our sums take different amounts of work.
On Julia 1.11 and later, `Threaded()` uses the `:greedy` scheduler, so a task that finishes one sum can start on the next available one.

```@docs; canonical=false
MoreMaps.Threaded
```

### OhMyThreaded

By default `OhMyThreaded()` groups consecutive elements together.
For uneven work as in our example, we can switch to `:greedy`.

```@example MoreMaps
using OhMyThreads
C = Chart(OhMyThreaded(; scheduler = :greedy))
map(f, C, ns)
```

```@docs; canonical=false
MoreMaps.OhMyThreaded
```

### Polyestered

Load `Polyester` to use `Polyestered()`.
If you want to measure the time and memory used by the map, you can attach a [`Monitor`](progress.md#Time-and-memory).

```@docs; canonical=false
MoreMaps.Polyestered
```

## Files and network requests

### Asyncmap

If a call spends most of its time waiting, e.g. for a network response, you can start other calls on the same thread while you wait.

```@docs; canonical=false
MoreMaps.Asyncmap
```

## Several processes

You can also split the work between Julia processes on one or more machines.
Since each process has its own memory, allow time for sending the inputs to the workers and collecting their results.

### Pmap

Start workers with `addprocs` from `Distributed`.
Use `@everywhere` to load `MoreMaps` and define your function on all the workers.

```@docs; canonical=false
MoreMaps.Pmap
```

### Daggermap

For `Daggermap()` use `@everywhere using MoreMaps, Dagger`.
In a single process the default batch size gives you at most four tasks, even if you have more threads.
For slow calls try `Daggermap(; batchsize = 1)`.

```@docs; canonical=false
MoreMaps.Daggermap
```
