```@meta
CurrentModule = MoreMaps
```

# [MoreMaps.jl](https://www.github.com/brendanjohnharris/MoreMaps.jl)

A flexible mapping framework for Julia that provides different parallel backends, progress tracking, and iteration patterns.

## Features

- **Multiple backends**: `Sequential`, `Threaded`, `OhMyThreaded`, `Polyestered`, `Asyncmap`, distributed `Pmap`, and `Daggermap` execution
- **Progress tracking**: `LogLogger`, `ProgressLogger`, `TermLogger`, `QualityLogger`, a `CallbackLogger` for programmatic sinks, and a `CompositeLogger` to combine them
- **Resource monitoring**: `Monitor` records the wall time and allocations of a map at no per-element cost
- **Nested array support**: Map over specific leaf types in nested array structures
- **Cartesian (and arbitrary) expansions**: Easy combinatorial iteration over inputs
- **Tuple / NamedTuple inputs**: Map over `Tuple`s and `NamedTuple`s, returning the same shape
- **`DimensionalData` support**: Map directly over `Dimension` arguments
- **Extensible**: a backend or a logger is a handful of methods; see [Extending MoreMaps](interface.md)

## Quick Start

```@example MoreMaps
using MoreMaps

# Basic usage with default sequential backend
x = rand(100)
C = Chart()
y = map(sqrt, C, x)

# Use threading for parallel execution
C_threaded = Chart(Threaded())
y_threaded = map(sqrt, C_threaded, x)

# Add progress tracking
C_progress = Chart(Threaded(), LogLogger(10))
y_progress = map(sqrt, C_progress, x)
```

You can also pass a backend or a logger directly to `map`, and a default `Chart` around it is constructed for you. Keep the parentheses: write `Threaded()`, not `Threaded`.

```@example MoreMaps
using MoreMaps
x = rand(10)
map(sqrt, Threaded(), x)        # equivalent to map(sqrt, Chart(Threaded()), x)
map(sqrt, LogLogger(5), x)      # equivalent to map(sqrt, Chart(LogLogger(5)), x)
```

## Basics

The basis of a `MoreMaps` map is the `Chart` type, which configures how mapping operations are executed.

A `Chart` is parameterised by four things:

- `backend`: Specifies the execution backend
- `progress`: Configures the progress logging behavior
- `leaf`: The element type where recursion terminates, used for mapping nested arrays. Stored as a type parameter rather than a field.
- `expansion`: Determines how the input iterables are combined (e.g. Cartesian product). Either `NoExpansion()` or a `Function`.

A chart can be constructed using keywords or arbitrary-order positional arguments. The default `Chart()` applies the function to each element in order, like `Base.map`, and is constructed as:

```julia
C = Chart(backend   = Sequential(),    # No parallel execution; similar to Base.map
          progress  = NoProgress(),    # No progress logging
          leaf      = MoreMaps.All,    # Map over each element of the root array, like Base.map
          expansion = NoExpansion())   # Map over the original input arrays, as for Base.map

# Or, using positional arguments in any order. Each argument is dispatched on its
# type: `Backend` -> backend, `Progress` -> progress, `Type` -> leaf, `Function`
# -> expansion.
C = Chart(Sequential(), NoProgress(), MoreMaps.All, NoExpansion())

# Default behavior
C == Chart()
```

### Mapping

Once you have a Chart, pass it to the standard `Base.map` function:

```@example MoreMaps
using MoreMaps

x = rand(10)
C = Chart()
y = map(sqrt, C, x)
y == map(sqrt, x)
```

`Tuple` and `NamedTuple` inputs are supported and the result is returned with the same shape:

```@example MoreMaps
map(x -> x^2, Chart(), (1, 2, 3))             # -> Tuple
map(x -> x^2, Chart(), (a = 1, b = 2, c = 3)) # -> NamedTuple
```

A `map` with a `Chart` differs from `Base.map` in three ways:

- The element type of the output is inferred from the function and the element types of the inputs, not from the results: `map(identity, Chart(), Any[1, 2.5])` returns a `Vector{Any}`, where `Base.map` returns a `Vector{Real}`. A function that uses a non-constant global variable can also give a `Vector{Any}`: declare the variable `const`, or narrow the result with `identity.(y)`.
- The inputs must all be arrays, all be tuples, or all be named tuples. `collect` a generator, a `zip`, or a dictionary first.
- The first input sets the length of the output. Extra elements of the other inputs are ignored without a warning, and a shorter input throws a `BoundsError`.

See the following pages for details on configuring a `Chart`:

- [Backends](backends.md) - Execution strategies (`Sequential`, `Threaded`, `OhMyThreaded`, `Polyestered`, `Asyncmap`, `Pmap`, `Daggermap`), and when to use each
- [Progress](progress.md) - Progress tracking (`LogLogger`, `ProgressLogger`, `TermLogger`, `QualityLogger`, `CallbackLogger`, `CompositeLogger`, `NoProgress`) and resource monitoring (`Monitor`)
- [Leaves](leaf.md) - Nested array handling
- [Expansions](expansion.md) - Cartesian product and custom iterations
- [Extending MoreMaps](interface.md) - Writing your own backend or progress logger

## Time series

The output has the dimensions of the first input, so an array from `TimeseriesTools` keeps its labels. To run an analysis on every channel of a recording in parallel, map over its slices:

```@example MoreMaps
using TimeseriesTools
ts = Timeseries(randn(1000, 4), (0:999) * 0.01, Var(1:4))    # 4 channels
S = map(x -> powerspectrum(x, 0.5), Chart(Threaded()), eachslice(ts; dims = Var))
S[Var = At(2)]    # the spectrum of channel 2
```

`stack(S)` joins the spectra into one array with dimensions `𝑓` and `Var`.

## Related packages

- [`ThreadsX`](https://github.com/tkf/ThreadsX.jl): Base-compatible parallel APIs with deterministic results
- [`OhMyThreads`](https://github.com/JuliaFolds2/OhMyThreads.jl): task-based multithreading with chunking and schedulers, which `MoreMaps` can use as a backend
- [`Polyester`](https://github.com/JuliaSIMD/Polyester.jl): lightweight threading with lower overhead than `Threads.@threads`, also available as a backend
- [`Dagger`](https://github.com/JuliaParallel/Dagger.jl): dynamic task scheduling for distributed computing, available as a backend
- [`Transducers`](https://github.com/JuliaFolds/Transducers.jl) and [`Folds`](https://github.com/JuliaFolds/Folds.jl): composable, automatically parallelised reductions
- [`ParallelProgressMeter`](https://github.com/jekyllstein/ParallelProgressMeter.jl) and [`PmapProgressMeter`](https://github.com/slundberg/PmapProgressMeter.jl): progress bars for parallel and `pmap` tasks
