```@meta
CurrentModule = MoreMaps
```

# [MoreMaps.jl](https://github.com/brendanjohnharris/MoreMaps.jl)

Suppose you have a function you'd like to apply to each column of a recording.
How can you run the calculations in parallel and see how many are done?

## Installation

```julia
using Pkg
Pkg.add("MoreMaps")
```

## Quick start

Start Julia with `julia -t auto` to use multiple threads.
Let's try `MoreMaps` on a short vector first.

```@example MoreMaps
using MoreMaps
x = [1, 4, 9, 16]
map(sqrt, x)
```

To split the work between threads, insert `Threaded()` between the function and the data.

```@example MoreMaps
map(sqrt, Threaded(), x)
```

We get the results back in the same order even if the calls finish out of order.
Now let's add [progress messages](progress.md). We can combine the backend and the logger in a [`Chart`](@ref).

```@example MoreMaps
C = Chart(Threaded(), LogLogger(2))
map(sqrt, C, x)
nothing # hide
```

To see the messages without using threads, you can also write `map(sqrt, LogLogger(2), x)`.

## Time series

With [TimeseriesTools](../TimeseriesTools/index.md#Installation) we can calculate a [power spectrum](../TimeseriesTools/analysis/spectra.md) for each variable in a time series.
We'll pass the columns to `map` with `eachslice` and use `LogLogger(0)` for an update after each column.

```@example MoreMaps
using TimeseriesTools
t = (0:999) * 0.01
X = Timeseries(randn(1000, 4), t, Var(1:4))
C = Chart(Threaded(), LogLogger(0))
S = map(x -> powerspectrum(x, 0.5), C, eachslice(X; dims = Var))
nothing # hide
```

`S` keeps the variable labels, so we can pick out the second spectrum by its label.

```@example MoreMaps
S[Var = At(2)]
```

To put all four spectra in one array with dimensions `𝑓` and `Var`, use `stack`.

```@example MoreMaps
dims(stack(S))
```

## Basics

How does `Chart` know which argument is which?
It recognizes a [backend](backends.md) and a [progress logger](progress.md) by their types, so either order works.
You can also use keywords.

```@example MoreMaps
C = Chart(progress = LogLogger(2), backend = Threaded())
nothing # hide
```

A type on its own specifies where to stop in a [nested array](leaf.md) (`leaf`).
A function specifies how to [combine the inputs](expansion.md) (`expansion`).

`Chart()` runs one call at a time without printing progress.
It takes one element from each input per call, just like Julia's `map`.
Here are the defaults written out in full.

```@example MoreMaps
C = Chart(backend = Sequential(), progress = NoProgress(),
          leaf = MoreMaps.All, expansion = NoExpansion())
map(+, C, x, x)
```

### Tuples and named tuples

With these defaults, mapping over a tuple gives you a tuple. A named tuple keeps its names.

```@example MoreMaps
map(x -> x^2, C, (a = 1, b = 2, c = 3))
```

## Differences from `Base.map`

Use arrays, tuples, or named tuples as inputs. Named tuples mapped together need the same names in the same order.
For other iterators, e.g. a generator, use `collect` first.

Without an expansion the first array determines the size of the result.
Extra elements in a second vector are ignored, and a shorter vector gives a `BoundsError`.

`MoreMaps` allocates the output array before calling your function, using the input types to infer the result type.
Compare the two element types here.

```@example MoreMaps
a = Any[1, 2.5]
eltype(map(identity, Chart(), a)), eltype(map(identity, a))
```

A function that uses a nonconstant global can also give you an array of `Any`.
If the global is fixed, declare it `const`. You can also try `identity.(y)` to narrow the element type of a result `y`.
