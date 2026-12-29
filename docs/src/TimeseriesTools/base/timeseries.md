```@meta
CurrentModule = TimeseriesBase
```

# Time series

A time series is an array with time as its first dimension.
[`Timeseries`](@ref) takes the values you measured, followed by the times at which you measured them.

## From values and times

For a single variable you can use a vector. For several variables, put each one in a column and label the columns with [`Var`](@ref).

```@example types
using TimeseriesTools
t = 0.0:0.01:0.99
x = Timeseries(rand(100), t)                 # one variable
m = Timeseries(rand(100, 4), t, Var(1:4))    # four variables
```

You can also pass `𝑡(t)` in place of `t`. The times can have [units](unitful.md) or be [dates](dates.md).

## Regular sampling

To compute the [power spectrum](../analysis/spectra.md) of `x`, we need a regularly sampled series.
We can check whether Julia recognizes it as one with `isa`.

```@example types
x isa RegularTimeseries
```

What if we read the same times from a file?
We'd usually get a vector of numbers, like the one we get by calling `collect(t)`.

```@example types
v = Timeseries(parent(x), collect(t))
v isa RegularTimeseries
```

Only a range counts as regular. If the times are evenly spaced, we can turn the vector back into a range with [`regularize`](@ref).

```@example types
regularize(v) isa RegularTimeseries
```

For measurements taken at irregular intervals, use [`resample`](../analysis/interpolation.md) to interpolate onto a regular grid.
The type `IrregularTimeseries` includes regular series too, so use `isa RegularTimeseries` for the test above.

## Name and metadata

You can give a recording a name and store additional information, such as the subject number, in its metadata.

```@example types
s = Timeseries(rand(3), 0.0:0.1:0.2;
               name = :lfp, metadata = Dict(:subject => 1))
name(s), metadata(s)[:subject]
```

## Spike trains

A series of `Bool` values is a [`SpikeTrain`](@ref).
If you have one value per time bin, [`spiketimes`](@ref) gives you just the times where the value is `true`.

```@example types
binned = Timeseries([false, true, false, true], 0.0:0.1:0.3)
binned isa SpikeTrain, spiketimes(binned)
```

If you already have the spike times, [`spiketrain`](@ref) marks each of them with `true`.
See [Spike trains](../analysis/spiketrains.md) for examples.

## From differential-equation solutions

With `SciMLBase` loaded, you can pass a solution directly to `Timeseries`.
For example, let's solve the equations for a harmonic oscillator with `OrdinaryDiffEq`, which loads `SciMLBase` for us.

```julia
using OrdinaryDiffEq, TimeseriesTools
f(u, p, t) = [u[2], -u[1]]
problem = ODEProblem(f, [1.0, 0.0], (0.0, 10.0))
sol = solve(problem, Tsit5(); saveat = 0.01)
x = Timeseries(sol)          # two variables, Var(1:2)
x = regularize(x)            # now regular
metadata(x)[:retcode]        # the return code of the solver
```

The two components of the state vector become the columns of `x`.
Here `saveat` gives us evenly spaced times stored in a vector, so we call `regularize`.
You can retrieve the solver algorithm and return code from the metadata under `:alg` and `:retcode`.

If a callback saves the state several times at the same instant, `Timeseries` keeps the last state at that time.
You'll find the earlier ones in `metadata(x)[:callback_values]`.
For an `EnsembleSolution` you get a vector of time series indexed by [`Obs`](@ref).

## Type names

The aliases below let you write methods for particular kinds of series, e.g. `f(x::RegularTimeseries)`.
They can overlap. For instance, `m` is both a `MultivariateTimeseries` and a `RegularTimeseries`, a combination called `MultivariateRegular`.

```@example types
m isa MultivariateRegular
```

!!! note
    A `ToolsArray` with DimensionalData's `Ti` as its first dimension also qualifies as an [`AbstractTimeseries`](@ref).
    [`times`](@ref) and functions that call it look for [`𝑡`](arrays.md#Selection-by-label) specifically.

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
