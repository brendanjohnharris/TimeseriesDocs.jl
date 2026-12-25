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

A backend decides how the elements of a map are computed: one after another, on several threads, or in
several Julia processes, which can run on different machines. Pass it to a `Chart`, which holds the
settings of the map:

```@example MoreMaps
using MoreMaps
C = Chart(Threaded())    # on several threads
map(x -> x^2, C, 1:5)
```

- To try another backend, replace `Threaded()`. The function and the data stay the same, but some backends need
  threads, workers, or a package, as listed below.
- Keep the parentheses. `Chart(Threaded)` sets the [leaf type](leaf.md) instead of the backend, and
  `map` then throws "Leaf type Threaded not found".

## Choosing a backend

| Task | Backend | Needs | Overhead per element |
|:---|:---|:---|:---|
| Compute on several threads | [`Threaded`](#Threaded) | threads | 4 µs |
| Compute many fast elements that take similar times | [`OhMyThreaded`](#OhMyThreaded) | `OhMyThreads`, threads | 0.2 µs |
| The same, if you need no progress logger | [`Polyestered`](#Polyestered) | `Polyester`, threads | 1 µs |
| Load files or wait for a network | [`Asyncmap`](#Asyncmap) | none | 5 µs |
| Compute slow elements in several processes | [`Pmap`](#Pmap) | workers | 100 µs |
| Use several machines or different kinds of hardware | [`Daggermap`](#Daggermap) | `Dagger`; threads or workers | 3 µs, in batches |
| Compute small or fast maps, or debug | [`Sequential`](#Sequential), the default | none | 0.2 µs |

- If a backend needs threads, start Julia with `julia -t auto`.
- If a backend needs workers, which are additional Julia processes, start them with `addprocs` from the
  standard library `Distributed`.
- If a backend needs a package, load the package with `using`. Otherwise, `map` throws "No map method
  defined for Chart type ...".
- The overhead is the minimum time that a backend adds to each element, to schedule the element and to
  store its result. The values are approximate, for a trivial function with Julia 1.12, 20 threads, and
  4 workers. To measure them on your own machine, run
  [`benchmark/backend_benchmark.jl`](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/benchmark/backend_benchmark.jl)
  from the `MoreMaps` repository.
- If an element takes only a few nanoseconds, such as the `sqrt` of a number, plain `map(f, x)` or
  broadcasting with `f.(x)` is faster than every backend here, `Sequential` included.

## Several threads

Threads share the work, and the memory, of one Julia process on one machine.

### Threaded

`Threaded()` uses Julia's own `Threads.@threads`. With Julia 1.11 and later, each free thread takes the
next element, so the elements can take similar or different times.

```@docs; canonical=false
MoreMaps.Threaded
```

### OhMyThreaded

Use `OhMyThreaded()` for many fast elements that take similar times. By default, each thread gets one
block of consecutive elements, so a thread with fast elements finishes early and waits.

If the elements take different times, choose the scheduler `:greedy`. Each free thread then takes the
next element, as with `Threaded()`:

```julia
using OhMyThreads
C = Chart(OhMyThreaded(; scheduler = :greedy))
```

```@docs; canonical=false
MoreMaps.OhMyThreaded
```

### Polyestered

Use `Polyestered()` for many fast elements that take similar times, if you need no progress logger.

`Polyestered()` accepts only `NoProgress()` and [`Monitor()`](progress.md#Time-and-memory). The tasks of
`Polyester` must not yield, that is, pause to let other tasks run, and every other logger yields when it
reports.

```@docs; canonical=false
MoreMaps.Polyestered
```

## Files and network requests

Elements that mostly wait, for a file to load or for a reply from the network, can overlap: while one
element waits, others continue.

### Asyncmap

`Asyncmap()` overlaps the waiting times. Elements that only compute gain nothing.

```@docs; canonical=false
MoreMaps.Asyncmap
```

## Several processes

The processes can run on one machine or on several. Each process has its own memory, so the data are packed
and sent to the workers, and the results are sent back. This step, called serialization, takes time.

### Pmap

Use `Pmap()` for elements that take more than about 10 ms each. For faster elements, serialization takes
most of the time.

```@docs; canonical=false
MoreMaps.Pmap
```

### Daggermap

`Daggermap()` hands the elements to the scheduler of `Dagger`, which can use several machines and
different kinds of hardware.

- If you use workers, load both packages on them first: `@everywhere using MoreMaps, Dagger`.
- If you use only one process, set the batch size yourself, for example `Daggermap(; batchsize = 1)` for
  slow elements. By default, the elements are divided into about four batches per process, whatever the
  number of threads, so a single process works on at most four elements at once.
- Keywords such as `scope` and `occupancy` go to the scheduler and apply to each batch.

```@docs; canonical=false
MoreMaps.Daggermap
```

## One element after another

Stay with the default for small or fast maps, for debugging, and for functions that depend on the order
of the calls.

### Sequential

`Sequential()` is the default, and computes the elements in order, one at a time.

```@docs; canonical=false
MoreMaps.Sequential
```
