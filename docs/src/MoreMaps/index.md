```@meta
CurrentModule = MoreMaps
```

# [MoreMaps.jl](https://www.github.com/brendanjohnharris/MoreMaps.jl)

With `MoreMaps`, you choose how Julia's `map` runs: in parallel, with progress messages, over nested
arrays, or over all combinations of several inputs. The settings are held by a `Chart`, which you pass
to `map`.

| Task | Page |
|:---|:---|
| Run a map in parallel, on several threads or machines | [Backends](backends.md) |
| See how far a long map is, or record its time and memory | [Progress and monitoring](progress.md) |
| Map over the elements of nested arrays | [Nested arrays](leaf.md) |
| Map over all combinations of parameters | [Combinations of inputs](expansion.md) |
| Write your own backend or progress logger | [Extending MoreMaps](interface.md) |

## Quick start

The chart goes between the function and the data. An empty `Chart()` takes the elements one after
another. Add a backend, such as `Threaded()`, to use several threads, and a logger, such as
`LogLogger(10)`, to print the progress:

```@example MoreMaps
using MoreMaps
x = rand(100)

C = Chart()                             # one element after another
y = map(sqrt, C, x)

C = Chart(Threaded())                   # on several threads
y = map(sqrt, C, x)

C = Chart(Threaded(), LogLogger(10))    # with about 10 messages
y = map(sqrt, C, x)
```

`Threaded()` uses the threads that Julia was started with, so start Julia with `julia -t auto`.

If you need only a backend or only a logger, pass it to `map` without a chart:

```@example MoreMaps
using MoreMaps
x = rand(10)
map(sqrt, Threaded(), x)      # same as map(sqrt, Chart(Threaded()), x)
map(sqrt, LogLogger(5), x)    # same as map(sqrt, Chart(LogLogger(5)), x)
```

Keep the parentheses: write `Threaded()`, not `Threaded`.

## Basics

A `Chart` holds four settings:

| Setting | Decides | Default |
|:---|:---|:---|
| `backend` | how the elements are computed | `Sequential()`: one after another |
| `progress` | how the progress is reported | `NoProgress()`: not at all |
| `leaf` | what your function receives from a nested array | `MoreMaps.All`: each element of the outer array |
| `expansion` | how several inputs are combined | `NoExpansion()`: element by element |

Set them with keywords, or give the values alone, in any order. A value without a keyword is recognized
by its type: a backend, a logger, a type for `leaf`, or a function for `expansion`. These three charts
are equal:

```julia
Chart()
Chart(backend = Sequential(), progress = NoProgress(),
      leaf = MoreMaps.All, expansion = NoExpansion())
Chart(Sequential(), NoProgress(), MoreMaps.All, NoExpansion())
```

With these defaults, the function is applied to each element in order, as with Julia's own `map`:

```@example MoreMaps
using MoreMaps

x = rand(10)
C = Chart()
y = map(sqrt, C, x)
y == map(sqrt, x)
```

### Tuples and named tuples

The inputs can also be tuples or named tuples. The result then has the same form:

```@example MoreMaps
map(x -> x^2, Chart(), (1, 2, 3))                # a tuple
map(x -> x^2, Chart(), (a = 1, b = 2, c = 3))    # a named tuple
```

## Time series

The output has the dimensions of the first input, so an array from `TimeseriesTools` keeps its labels.
To analyze every variable of a multivariate series in parallel, map over its slices:

```@example MoreMaps
using TimeseriesTools
t = (0:999) * 0.01
X = Timeseries(randn(1000, 4), t, Var(1:4))    # 4 variables
S = map(x -> powerspectrum(x, 0.5), Chart(Threaded()),
        eachslice(X; dims = Var))
S[Var = At(2)]                                 # spectrum of variable 2
```

`stack(S)` joins the spectra into one array with dimensions `𝑓` and `Var`.

## Differences from `Base.map`

- The inputs must all be arrays, all be tuples, or all be named tuples with the same names in the same order.
  For a generator, a `zip`, or a dictionary, call `collect` first.
- The first input sets the length of the output. If another input is longer, its extra elements are
  ignored without a warning. If it is shorter, `map` throws a `BoundsError`.
- The element type of the output is inferred from the function and the element types of the inputs, not
  from the results. For example, `map(identity, Chart(), Any[1, 2.5])` returns a `Vector{Any}`, where
  `Base.map` returns a `Vector{Real}`.
- If the function uses a global variable that is not constant, the result can also be a `Vector{Any}`.
  Declare the variable `const`, or narrow the result with `identity.(y)`.

## Related packages

- [`ThreadsX`](https://github.com/tkf/ThreadsX.jl): parallel versions of functions from `Base`, with
  deterministic results
- [`OhMyThreads`](https://github.com/JuliaFolds2/OhMyThreads.jl): task-based multithreading with
  chunking and schedulers, also available as a backend
- [`Polyester`](https://github.com/JuliaSIMD/Polyester.jl): threading with lower overhead than
  `Threads.@threads`, also available as a backend
- [`Dagger`](https://github.com/JuliaParallel/Dagger.jl): dynamic task scheduling for distributed
  computing, also available as a backend
- [`Transducers`](https://github.com/JuliaFolds/Transducers.jl) and
  [`Folds`](https://github.com/JuliaFolds/Folds.jl): composable reductions that run in parallel
  automatically
- [`ParallelProgressMeter`](https://github.com/jekyllstein/ParallelProgressMeter.jl) and
  [`PmapProgressMeter`](https://github.com/slundberg/PmapProgressMeter.jl): progress bars for parallel
  and `pmap` tasks
