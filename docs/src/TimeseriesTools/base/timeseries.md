```@meta
CurrentModule = TimeseriesBase
```

# Time series

## From values and times

[`Timeseries`](@ref) takes a vector or matrix of values followed by the time points.
For a matrix, use [`Var`](@ref) to label the columns.

```@example types
using TimeseriesTools
t = 0.0:0.01:0.99
x = Timeseries(rand(100), t)                 # one variable
m = Timeseries(rand(100, 4), t, Var(1:4))    # four variables
```

The time points can be numbers, [quantities with units](unitful.md), or [dates](dates.md).
`Timeseries` wraps the time points in [`𝑡`](arrays.md#Selection-by-label) unless you pass
a dimension explicitly. Use `𝑡(t)` for time, since [`times`](@ref) and the methods that call
`times` do not recognize `DimensionalData.Ti`.

## Regular sampling

A series with a range of time points is a `RegularTimeseries`, as required for a
[power spectrum](../analysis/spectra.md) of a sampled signal.

```@example types
i = Timeseries(rand(50), sort(rand(50)))     # at random times
x isa RegularTimeseries, i isa RegularTimeseries
```

Evenly spaced times read from a file usually form a vector. Use [`regularize`](utils.md#Nearly-regular-times)
to replace the vector with a range. Test for regular sampling with `isa RegularTimeseries`,
since `IrregularTimeseries` includes regular series.

## Name and metadata

Use `name` to identify the series and `metadata` for information about the recording.

```@example types
s = Timeseries(rand(3), 0.0:0.1:0.2;
               name = :lfp, metadata = Dict(:subject => 1))
name(s), metadata(s)[:subject]
```

## Spike trains

A series of `Bool` values is a [`SpikeTrain`](@ref). For a binned train, `spiketimes` selects
the times at which the value is `true`.

```@example types
binned = Timeseries([false, true, false, true], 0.0:0.1:0.3)
binned isa SpikeTrain, spiketimes(binned)
```

To construct a train directly from spike times, use [`spiketrain`](../analysis/spiketrains.md).

## From differential-equation solutions

With `SciMLBase` loaded (here by `OrdinaryDiffEq`), `Timeseries(sol)` gives one column per
state variable. Even with a fixed `saveat`, the solver stores the times in a vector,
so we call `regularize` before computing a spectrum.

```julia
using OrdinaryDiffEq, TimeseriesTools
f(u, p, t) = [u[2], -u[1]]
problem = ODEProblem(f, [1.0, 0.0], (0.0, 10.0))
sol = solve(problem, Tsit5(); saveat = 0.01)
x = Timeseries(sol)          # two variables, Var(1:2)
x = regularize(x)            # now regular
metadata(x)[:retcode]        # the return code of the solver
```

The metadata include the solver algorithm (`:alg`) and return code (`:retcode`).
If a callback saves several states at the same time, the series keeps the last state and
`metadata(x)[:callback_values]` holds the earlier states.

An `EnsembleSolution` gives a vector of time series indexed by [`Obs`](@ref).

## Type names

Use these aliases for dispatch, as in `f(x::RegularTimeseries)`. A series can match several aliases.

| Type | Series |
|:---|:---|
| [`AbstractTimeseries`](@ref) | first dimension is a time dimension, usually `𝑡` |
| [`UnivariateTimeseries`](@ref) | one dimension |
| [`MultivariateTimeseries`](@ref) | two dimensions, time first |
| [`RegularTimeseries`](@ref) | times stored as a range |
| [`UnivariateRegular`](@ref) | one dimension, times stored as a range |
| [`MultivariateRegular`](@ref) | two dimensions, times stored as a range |
| [`MultidimensionalTimeseries`](@ref) | every dimension regularly sampled |
| [`IrregularTimeseries`](@ref) | times stored as any vector, ranges included |
| [`UnitfulTimeseries`](@ref) | times with units (see [Units](unitful.md)) |
| [`DateTimeseries`](@ref) | times from `Dates` (see [Dates](dates.md)) |
| [`SpikeTrain`](@ref) | `Bool` values, `true` at each spike |

For example, `m` has four variables sampled at regular intervals.

```@example types
m isa MultivariateRegular
```

## Reference

```@docs
AbstractTimeseries
UnivariateTimeseries
MultivariateTimeseries
RegularTimeseries
IrregularTimeseries
MultidimensionalTimeseries
UnivariateRegular
MultivariateRegular
SpikeTrain
UnivariateSpikeTrain
MultivariateSpikeTrain
TimeIndex
RegularIndex
RegularTimeIndex
IrregularIndex
IrregularTimeIndex
MultidimensionalIndex
Timeseries
```
