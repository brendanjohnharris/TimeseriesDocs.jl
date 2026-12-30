```@meta
CurrentModule = TimeseriesTools
```

# Extensions

An *extension* adds methods to a package when another package is loaded.
For example, `TimeseriesTools` defines `impute`, but the method that fills gaps in a time series requires `DataInterpolations`.

```@example extensions
using TimeseriesTools, DataInterpolations
x = Timeseries([1.0, 2.0, 3.0, NaN, 5.0, 6.0, 7.0], 0:6)
impute(x, LinearInterpolation)
```

The interpolated value at time 3 is 4, halfway between the two neighboring values.
For the error message when the extension is missing, see [Missing extensions](#Missing-extensions).

## TimeseriesTools

After `using TimeseriesTools`, load the package in the first column for the methods in the second.

| Load | Adds |
|:---|:---|
| `using DSP` | [`bandpass`, `highpass`, `lowpass`](analysis/filtering.md), `DSP.hilbert`, `analyticphase`, `analyticamplitude`, `instantaneousfreq`, `isoamplitude`, `phasestitch`, and [`downsample`](analysis/interpolation.md#Lower-sampling-rates) |
| `using DataInterpolations` | [`interpolate`, `upsample`, `resample`, and `impute`](analysis/interpolation.md) along one dimension at a time |
| `using DataInterpolationsND` | `interpolate`, `upsample`, and `resample` over [several dimensions together](analysis/interpolation.md#Several-axes-at-once) |
| `using NaturalNeighbours` | `TimeseriesTools.interpolate` for natural-neighbor interpolation of a matrix |
| `using ContinuousWavelets` | [`waveletspectrogram`](@ref) |
| `using Optim, ForwardDiff` | [MAPPLE](analysis/peaks.md) refinement with `fit!` and uncertainty estimates with `vcov` and `stderror` |
| `using Distributions` | [Spike train simulation](analysis/spiketrains.md) with `gammarenewal`, `gammarenewal!`, and `pointprocess!` |
| `using Autocorrelations` | `fftacf`, `dotacf`, and [`msdist`](@ref) indexed by lag (`fftacf!` and `dotacf!` write to the supplied vector) |
| `using Bootstrap` | [Confidence intervals](analysis/stats.md#Bootstrap-confidence-intervals) with `bootstrapmean`, `bootstrapmedian`, and `bootstrapaverage` |
| `using ComplexityMeasures` | `StateSpaceSet(x)` for a labeled array |
| `using GeneralizedPhase` | `GeneralizedPhase.generalized_phase` for each variable of a regular series |
| `using CUDA` | `CuArray(x)` moves the data to the GPU and preserves the dimensions. For `waveletspectrogram`, load `ContinuousWavelets` as well and omit `pass` |

## TimeseriesBase

`TimeseriesTools` re-exports `TimeseriesBase`.

| Load | Adds |
|:---|:---|
| `using JLD2` | [`.jld2` files](base/io.md) with `savetimeseries`, `loadtimeseries`, `loadtoolsarray`, and `toolsarray_typemap` |
| `using SciMLBase` or a solver such as `OrdinaryDiffEq` | [`Timeseries(sol)`](base/timeseries.md#From-differential-equation-solutions) for individual and ensemble solutions |

## Other packages

The following extensions belong to the package named in each heading. Load that package first.

### TimeseriesMakie

Load `TimeseriesTools` for [plots of labeled arrays](../TimeseriesMakie/index.md), including
spike rasters and [`spectrumplot`](@ref TimeseriesMakie.spectrumplot).

### TimeseriesToolsSurrogates

Load `TimeseriesTools` to generate [surrogates](analysis/surrogates.md) of a `SpikeTrain` or a labeled array.
The surrogate keeps the dimensions of the original array.

### TimeseriesFeatures

In `TimeseriesFeatures`, `firstcrossingacf` and `RAD` require `StatsBase`, which `TimeseriesTools` loads.
Loading `TimeseriesFeatures` alongside `TimeseriesTools` also provides [`TimeseriesTools.timescale`](analysis/stats.md), which estimates the lag at the first zero crossing of the autocorrelation.
See [Built-in features](analysis/featuresets.md#Built-in-features) for the features that require `StatsBase`, `DSP`, or `Associations`.

### Normalization

| Load | Adds |
|:---|:---|
| `using DimensionalData` | A `UnitEnergy` that accounts for the sampling period of a regularly sampled array |
| `using Unitful` | `fit` and `normalize` for arrays with units (`Quantity` values), with [some limits](../Normalization/index.md#Extensions) |
| `using DataFrames` | `fit`, `normalize!`, and `denormalize!` for a `DataFrame` |

### MoreMaps

| Load | Adds |
|:---|:---|
| `using Dagger` | The [backend](../MoreMaps/backends.md) `Daggermap` |
| `using OhMyThreads` | The backend `OhMyThreaded` |
| `using Polyester` | The backend `Polyestered` |
| `using ProgressLogging` | The [progress logger](../MoreMaps/progress.md) `ProgressLogger` |
| `using Term` | The progress logger `TermLogger` |
| `using DimensionalData` | `map` over [dimensions](../MoreMaps/expansion.md#Dimension-sweeps) |

## Names exported twice

Both `DSP` and `TimeseriesTools` export `resample`.
If you load both packages, calling `resample` by name alone can give an `UndefVarError`.
Write `TimeseriesTools.resample` at each call or import the function explicitly at the start of the script.

```julia
using TimeseriesTools, DataInterpolations, DSP
using TimeseriesTools: resample
```

The same choice applies to the other names shared with `TimeseriesTools`.

| Name | Also exported by |
|:---|:---|
| [`resample`](@ref) | `DSP` |
| [`downsample`](@ref) | `ComplexityMeasures` |
| [`interpolate`](@ref) | `NaturalNeighbours` |
| `name` | `ContinuousWavelets` |
| `width`, `Mixed` | Makie and its backends |

## Missing extensions

In a fresh session with only `TimeseriesTools` loaded, the call to `impute` fails.
The hint at the end of the message names the package to load.

```julia-repl
julia> using TimeseriesTools

julia> impute(Timeseries(randn(100), 0.0:0.01:0.99))
ERROR: MethodError: no method matching impute(::ToolsArray{Float64, 1, …})
The function `impute` exists, but no method is defined for this
combination of argument types.

Hint: calling `impute` requires the DataInterpolationsExt extension.
Run `using DataInterpolations` to enable it.
```

Some methods give no hint.
Load `DSP` for `bandpass`, `highpass`, and `lowpass` with a specified cutoff.
Without a cutoff each returns the original series, even if `DSP` is absent.

For `MAPPLE`, load both `Optim` and `ForwardDiff` for `fit!`, `vcov`, and `stderror`.
For `loadtoolsarray`, load `JLD2`. For `TimeseriesTools.timescale`, load `TimeseriesFeatures`.
