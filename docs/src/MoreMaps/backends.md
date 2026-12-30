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

A backend determines which task or process evaluates each call to the mapped function.
For example, the sums below have different numbers of terms. With `Threaded()`, a thread that finishes a short sum can start another while a longer sum is still running.
Start Julia with `julia -t auto` to use several threads.

```@example MoreMaps
using MoreMaps
f(n) = sum(sin, 1:n)
ns = [100, 100_000, 1000, 10_000]
map(f, Chart(Threaded()), ns)
```

Pass the backend as an instance to [`Chart`](@ref).
Without the parentheses, `Chart(Threaded)` sets the [leaf type](leaf.md) to `Threaded` and the example fails with `Leaf type Threaded not found`.

## Choosing a backend

For short calculations, scheduling each call can cost more than evaluating the function.
The [benchmark](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/benchmark/backend_benchmark.jl) measures the minimum overhead of scheduling a call and storing the result.
The approximate times below are for Julia 1.12 with 20 threads and four workers.

| Backend | Use | Requires | Overhead per element |
|:---|:---|:---|:---|
| [`Sequential`](#Sequential) | Small maps, debugging, or order-dependent calls | none | 0.2 µs |
| [`Threaded`](#Threaded) | Computations of uneven duration | threads | 4 µs |
| [`OhMyThreaded`](#OhMyThreaded) | Many short computations of similar duration | `OhMyThreads`, threads | 0.2 µs |
| [`Polyestered`](#Polyestered) | Short computations without progress messages | `Polyester`, threads | 1 µs |
| [`Asyncmap`](#Asyncmap) | File or network access | none | 5 µs |
| [`Pmap`](#Pmap) | Long computations across processes | workers | 100 µs |
| [`Daggermap`](#Daggermap) | Multiple machines or different kinds of hardware | `Dagger` with threads or workers | 3 µs in batches |

If `map` reports `No map method defined for Chart type`, load the package for that backend before calling `map`.

### Sequential

Keep the default backend if the order of the calls matters.

```@docs; canonical=false
MoreMaps.Sequential
```

## Several threads

Threads share the memory of a single Julia process.

### Threaded

On Julia 1.11 and later, `Threaded()` uses the `:greedy` scheduler. Each task takes the next available element as soon as it finishes the previous one.

```@docs; canonical=false
MoreMaps.Threaded
```

### OhMyThreaded

By default, `OhMyThreaded()` assigns consecutive blocks of elements to tasks, with at most one block per thread.
For sums of different lengths, as above, you can select the same scheduler as `Threaded()`.

```@example MoreMaps
using OhMyThreads
C = Chart(OhMyThreaded(; scheduler = :greedy))
map(f, C, ns)
```

```@docs; canonical=false
MoreMaps.OhMyThreaded
```

### Polyestered

Load `Polyester` for `Polyestered()`.
A Polyester task cannot pause to let another task run, as most loggers require.
The only supported loggers are `NoProgress()` and [`Monitor()`](progress.md#Time-and-memory).

```@docs; canonical=false
MoreMaps.Polyestered
```

## Files and network requests

### Asyncmap

While one task waits for a file or a network response, another can run on the same thread.

```@docs; canonical=false
MoreMaps.Asyncmap
```

## Several processes

Each process has its own memory. For short calls, sending the arguments and results between processes can take longer than the calculation.

### Pmap

Start workers with `addprocs` from `Distributed`.
Use `@everywhere` to load `MoreMaps` and define the mapped function on every worker.

```@docs; canonical=false
MoreMaps.Pmap
```

### Daggermap

For several processes, load both packages with `@everywhere using MoreMaps, Dagger`.
By default, `Daggermap` divides the work into about four batches per process, regardless of the number of threads.
In a single process with more than four threads, you can distribute long calculations individually with `Daggermap(; batchsize = 1)`.

```@docs; canonical=false
MoreMaps.Daggermap
```
