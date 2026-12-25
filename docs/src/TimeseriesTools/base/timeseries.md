```@meta
CurrentModule = TimeseriesBase
```

# Time series

The core type hierarchy. Every concrete time-series type is a subtype of
[`AbstractTimeseries`](@ref), specialised by regularity (regular vs irregular sampling)
and dimensionality (univariate vs multivariate). The names below are type *aliases* for a
[`ToolsArray`](@ref) with a particular kind of time lookup, so a value can belong to several
of them at once: a regularly sampled vector is a `UnivariateTimeseries`, a
`RegularTimeseries` and a `UnivariateRegular`.

```
AbstractTimeseries                 any ToolsArray whose first dimension is 𝑡
├── UnivariateTimeseries           1-D
├── MultivariateTimeseries         2-D, time on the first dimension
├── RegularTimeseries              time lookup is an AbstractRange
│   ├── UnivariateRegular
│   ├── MultivariateRegular
│   └── MultidimensionalTimeseries every dimension is regularly sampled
├── IrregularTimeseries            time lookup is any vector, ranges included
├── UnitfulTimeseries              time lookup carries Unitful units (see Unitful integration)
├── DateTimeseries                 time lookup holds Dates values (see Dates)
└── SpikeTrain                     Bool values, true at each spike
```

The constructor is [`Timeseries`](@ref): the first argument is the data, the second is
the time lookup (or `𝑡(...)`), and any further arguments are extra dimensions.

```@example types
using TimeseriesTools
x = Timeseries(rand(100),    0.0:0.01:0.99)            # regular, univariate
m = Timeseries(rand(100, 4), 0.0:0.01:0.99, Var(1:4))  # regular, multivariate
i = Timeseries(rand(50),     sort(rand(50)))           # irregular, univariate
x isa RegularTimeseries, m isa MultivariateRegular, i isa RegularTimeseries
```

To test for regular sampling, use `x isa RegularTimeseries`: every regular series is also an
`IrregularTimeseries`. Only a range counts as regular. Evenly spaced times in a vector, such as a
column read from a file, need [`regularize`](@ref) first.

Time lookups can be plain numbers (`Float64`), unitful quantities (see [Unitful
integration](unitful.md)), or `DateTime`s (see [Dates](dates.md)). The time dimension is
[`𝑡`](@ref), not the `Ti` of DimensionalData, which [`times`](@ref) and the analysis functions do
not recognize.

The keywords `name` and `metadata` attach a name and a dictionary of further information, which the
functions of the same names return:

```@example types
s = Timeseries(rand(3), 0.0:0.1:0.2; name = :lfp, metadata = Dict(:subject => 1))
name(s), metadata(s)[:subject]
```

A [`SpikeTrain`](@ref) is any series of `Bool` values, where `true` marks a spike.
[`spiketrain`](@ref) builds one from spike times and stores a `true` at each. A regularly sampled
series of `Bool`s is a spike train too:

```@example types
binned = Timeseries([false, true, false, true], 0.0:0.1:0.3)
binned isa SpikeTrain, spiketimes(binned)
```

See [Spike trains](../analysis/spiketrains.md).

## From differential-equation solutions

With `SciMLBase` loaded (it comes with any solver package, such as `OrdinaryDiffEq`),
`Timeseries` accepts a solution object directly. The time points become the lookup, each
element of the state vector a column, and the solver metadata (`alg`, `retcode`) is stored in the array's
metadata. A callback can save its time step twice, before and after it changes the state: the series
keeps the last value, and the earlier ones are stored in the metadata under `:callback_values`. An
`EnsembleSolution` becomes a vector of time series over an [`Obs`](@ref) dimension.

```julia
using OrdinaryDiffEq, TimeseriesTools
f(u, p, t) = [u[2], -u[1]]
sol = solve(ODEProblem(f, [1.0, 0.0], (0.0, 10.0)), Tsit5(); saveat = 0.01)
x = Timeseries(sol)            # a MultivariateTimeseries with Var(1:2)
x = regularize(x)              # now a MultivariateRegular
metadata(x)[:retcode]
```

A solution stores its times as a vector even when `saveat` spaces them evenly, so call
[`regularize`](@ref) before anything that needs regular sampling, such as a spectrum.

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
