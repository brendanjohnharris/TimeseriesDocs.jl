```@meta
CurrentModule = MoreMaps
```

# [MoreMaps.jl](https://github.com/brendanjohnharris/MoreMaps.jl)

`MoreMaps` extends Julia's `map` to run calculations in parallel and report their progress.
For example, each thread can compute the spectrum of a different channel in a recording.

## Installation

```julia
using Pkg
Pkg.add("MoreMaps")
```

## Quick start

Start Julia with `julia -t auto` to use several threads.
An ordinary call to `map` applies a function to each element of a collection in turn.

```@example MoreMaps
using MoreMaps
x = [1, 4, 9, 16]
map(sqrt, x)
```

A *backend* determines how to schedule those calls. Pass `Threaded()` between the function and the data to distribute the calls over threads.

```@example MoreMaps
map(sqrt, Threaded(), x)
```

The results follow the order of the inputs even when the calls finish in a different order.
To report progress as well, combine the backend and a [logger](progress.md) in a [`Chart`](@ref).

```@example MoreMaps
C = Chart(Threaded(), LogLogger(2))
map(sqrt, C, x)
nothing # hide
```

After the initial message, `LogLogger(2)` requests two progress reports.
Here the second and fourth elements trigger the reports, even if they finish out of order.
For progress messages alone, pass the logger directly to `map`, as in `map(sqrt, LogLogger(2), x)`.

## Time series

For a multivariate [time series](../TimeseriesTools/base/timeseries.md), each column contains the measurements of one variable.
`eachslice(X; dims = Var)` separates the columns so that each call to [`powerspectrum`](../TimeseriesTools/analysis/spectra.md) receives one series.
`LogLogger(0)` reports every completed call.

```@example MoreMaps
using TimeseriesTools, Random
Random.seed!(1)
t = (0:999) * 0.01
X = Timeseries(randn(1000, 4), t, Var(1:4))
C = Chart(Threaded(), LogLogger(0))
S = map(x -> powerspectrum(x, 0.5), C, eachslice(X; dims = Var))
nothing # hide
```

The vector of spectra retains the variable labels. Use the label of the second variable to select its spectrum.

```@example MoreMaps
S[Var = At(2)]
```

For a single matrix with one spectrum per column, use `stack`.

```@example MoreMaps
dims(stack(S))
```

The rows are indexed by frequency (`𝑓`) and the columns by variable (`Var`).

## Basics

`Chart` distinguishes a [backend](backends.md) from a progress logger by type, so the arguments can appear in either order.
You can also name the settings explicitly.

```@example MoreMaps
C = Chart(progress = LogLogger(2), backend = Threaded())
nothing # hide
```

By default, `Chart()` runs the calls in sequence without reporting progress.
For [nested arrays](leaf.md), `leaf` determines which elements the function receives.
For [several inputs](expansion.md), `expansion` specifies how to combine the elements.

The following settings give the defaults. Each call to `+` takes one element from each vector at the same position.

```@example MoreMaps
C = Chart(backend = Sequential(), progress = NoProgress(),
          leaf = MoreMaps.All, expansion = NoExpansion())
map(+, C, x, x)
```

### Tuples and named tuples

Without an expansion, a tuple gives a tuple and a named tuple retains its names.

```@example MoreMaps
map(x -> x^2, C, (a = 1, b = 2, c = 3))
```

When mapping over several named tuples, use the same names in the same order.

## Differences from `Base.map`

Use arrays, tuples, or named tuples. For other iterators, such as generators, call `collect` first.
Without an expansion, the first array determines the size of the result.
A longer second vector contributes only the elements that have a match in the first. A shorter vector gives a `BoundsError`.

`MoreMaps` infers the element type of the result before applying the function.

```@example MoreMaps
a = Any[1, 2.5]
eltype(map(identity, Chart(), a)), eltype(map(identity, a))
```

The chart gives `Any`, the declared element type of `a`. Julia's ordinary `map` narrows the type to `Real` using the values.
If a nonconstant global gives you a result `y` of type `Vector{Any}`, `identity.(y)` can narrow the element type.
