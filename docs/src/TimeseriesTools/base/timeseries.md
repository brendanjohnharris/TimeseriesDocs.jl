```@meta
CurrentModule = TimeseriesBase
```

# Time series

[`Timeseries`](@ref) takes an array of values followed by the sample times.
The times can be numbers, [quantities with units](unitful.md), or [dates](dates.md).

## From values and times

For a single variable, pass a vector of values.
For several variables sampled at the same times, put each variable in a column and label the columns with [`Var`](@ref).

```@example types
using TimeseriesTools
t = 0.0:0.01:0.99
x = Timeseries(rand(100), t)                 # one variable
m = Timeseries(rand(100, 4), t, Var(1:4))    # four variables
```

Both `x` and `m` have 100 samples along the first dimension, [`𝑡`](arrays.md#Selection-by-label).
You can also specify the dimension explicitly as `𝑡(t)` and pass further dimensions after `Var`.

## Regular sampling

The [power spectrum](../analysis/spectra.md) of a sampled signal requires a regularly sampled series.
Use `isa RegularTimeseries` to check the time axis.

```@example types
x isa RegularTimeseries
```

The test gives `true` since `t` is a range.
Reading the same times from a file usually gives a vector, as does `collect(t)`.

```@example types
v = Timeseries(parent(x), collect(t))
v isa RegularTimeseries
```

The times in `v` are still evenly spaced, but only a range counts as regular.
[`regularize`](utils.md#Nearly-regular-times) replaces the vector with a range, leaving the measurements unchanged.

```@example types
regularize(v) isa RegularTimeseries
```

For measurements taken at irregular intervals, load `DataInterpolations` and use [`resample`](../analysis/interpolation.md) to interpolate onto a regular grid.

## Name and metadata

Use `name` to identify a recording and `metadata` to attach a dictionary of further information, such as the subject number.

```@example types
s = Timeseries(rand(3), 0.0:0.1:0.2;
               name = :lfp, metadata = Dict(:subject => 1))
name(s), metadata(s)[:subject]
```

## Spike trains

A time series of `Bool` values is a [`SpikeTrain`](@ref).
In a binned train, `true` marks a bin containing a spike.

```@example types
binned = Timeseries([false, true, false, true], 0.0:0.1:0.3)
binned isa SpikeTrain, spiketimes(binned)
```

[`spiketimes`](@ref) returns the times of the two occupied bins, 0.1 and 0.3.
To construct a train directly from spike times, use [`spiketrain`](../analysis/spiketrains.md), which assigns `true` to each time.

## From differential-equation solutions

With `SciMLBase` loaded, `Timeseries` accepts a differential-equation solution.
Here we solve the equations of a harmonic oscillator with `OrdinaryDiffEq`, which loads `SciMLBase`.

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
The solver saves the times at intervals of 0.01, but stores the times in a vector.
The call to `regularize` gives the range needed for a spectrum.

The metadata include the solver algorithm (`:alg`) and return code (`:retcode`).
If a callback saves several states at the same time, `Timeseries` keeps the last state at that time and stores the earlier states in `metadata(x)[:callback_values]`.

An `EnsembleSolution` gives a vector with one series per run, indexed by [`Obs`](@ref).

## Type names

Use the type names below to write methods for particular kinds of series, e.g., `f(x::RegularTimeseries)`.
A series can have several of these types.
The matrix `m` is both a `MultivariateTimeseries` and a `RegularTimeseries`, a combination called `MultivariateRegular`.

```@example types
m isa MultivariateRegular
```

[`IrregularTimeseries`](@ref) accepts any vector of sample times, including a range, so even `m` is an `IrregularTimeseries`.

!!! note
    A `ToolsArray` with `DimensionalData.Ti` as the first dimension also qualifies as an [`AbstractTimeseries`](@ref).
    Use `𝑡` for [`times`](@ref) and the functions that call `times`.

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
