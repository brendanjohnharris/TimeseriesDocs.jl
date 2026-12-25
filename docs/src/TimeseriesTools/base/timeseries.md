```@meta
CurrentModule = TimeseriesBase
```

# Time series

[`Timeseries`](@ref) makes a time series from your values and their times. You can also attach a name and
other information, or convert the solution of a differential equation.

## From values and times

Give the values first, and the times second. Any further arguments are extra dimensions, such as
[`Var`](@ref) for the variables in the columns of a matrix:

```@example types
using TimeseriesTools
t = 0.0:0.01:0.99
x = Timeseries(rand(100), t)                 # one variable
m = Timeseries(rand(100, 4), t, Var(1:4))    # four variables
```

- The times can be plain numbers, quantities with units (see [Units](unitful.md)), or `DateTime` values
  (see [Dates](dates.md)).
- The times can also be given as a dimension, `𝑡(t)`.
- The time dimension is [`𝑡`](@ref), not the `Ti` of `DimensionalData`, which [`times`](@ref) and the
  analysis functions do not recognize. To type `𝑡`, see
  [Arrays and dimensions](arrays.md#Selection-by-label).

## Regular sampling

A series is *regular* if its times are a range, such as `0.0:0.01:0.99`. Some analyses, such as a power
spectrum, need a regular series. To test whether a series is regular, use `isa`:

```@example types
i = Timeseries(rand(50), sort(rand(50)))     # at random times
x isa RegularTimeseries, i isa RegularTimeseries
```

- Only a range counts as regular. If evenly spaced times are stored in a vector, such as a column read from
  a file, call [`regularize`](@ref) first, which replaces the vector by a range.
- Do not test with `IrregularTimeseries`: every regular series is also an `IrregularTimeseries`.

## Name and metadata

The keyword `name` gives a series a name, and `metadata` attaches a dictionary of further information. To
read them back, call the functions `name` and `metadata`:

```@example types
s = Timeseries(rand(3), 0.0:0.1:0.2;
               name = :lfp, metadata = Dict(:subject => 1))
name(s), metadata(s)[:subject]
```

## Spike trains

A [`SpikeTrain`](@ref) is a series of `Bool` values, where `true` marks a spike. [`spiketrain`](@ref) makes
one from a vector of spike times, and stores a `true` at each of these times. A regularly sampled series of
`Bool` values is a spike train too:

```@example types
binned = Timeseries([false, true, false, true], 0.0:0.1:0.3)
binned isa SpikeTrain, spiketimes(binned)
```

For the analysis of spike trains, see [Spike trains](../analysis/spiketrains.md).

## From differential-equation solutions

`Timeseries` also accepts the solution of a differential equation. The method needs `SciMLBase`, which comes
with any solver package, such as `OrdinaryDiffEq`. The time points of the solution become the time axis, and
each element of the state vector becomes a variable:

```julia
using OrdinaryDiffEq, TimeseriesTools
f(u, p, t) = [u[2], -u[1]]
problem = ODEProblem(f, [1.0, 0.0], (0.0, 10.0))
sol = solve(problem, Tsit5(); saveat = 0.01)
x = Timeseries(sol)          # two variables, Var(1:2)
x = regularize(x)            # now regular
metadata(x)[:retcode]        # the return code of the solver
```

- A solution stores its times as a vector, even when `saveat` spaces them evenly. Call
  [`regularize`](@ref) before anything that needs regular sampling, such as a spectrum.
- The metadata of the series holds the algorithm of the solver, under `:alg`, and its return code, under
  `:retcode`.
- If a callback changes the state, the solution can hold that time point twice, before and after the change.
  The series keeps the last value, and the metadata holds the earlier ones under `:callback_values`.
- An `EnsembleSolution`, which holds several runs, becomes a vector of time series over an [`Obs`](@ref)
  dimension.

## Type names

To write a method for one kind of series, use the name of its type, as in `f(x::RegularTimeseries)`:

| Type | Series |
|:---|:---|
| [`AbstractTimeseries`](@ref) | all series: the first dimension is `𝑡` |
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

These names are aliases for a [`ToolsArray`](@ref) of a particular kind, so a series can have several of
these types at once. For example, a regularly sampled vector is a `UnivariateTimeseries`, a
`RegularTimeseries`, and a `UnivariateRegular`. The four variables from the first example form a `MultivariateRegular`:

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
