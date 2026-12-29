```@meta
CurrentModule = TimeseriesTools
```

# Extensions

Julia loads an extension when you load the packages it requires. For example, after
`using TimeseriesTools`, `using DSP` enables `bandpass(x, [8, 12])`.

## TimeseriesTools

| Load | Adds |
|:---|:---|
| `using DSP` | [`bandpass`, `highpass`, `lowpass`](analysis/filtering.md), `DSP.hilbert`, `analyticphase`, `analyticamplitude`, `instantaneousfreq`, `isoamplitude`, `phasestitch`, and [`downsample`](analysis/interpolation.md#Lower-sampling-rates) |
| `using DataInterpolations` | [`interpolate`, `upsample`, `resample`, and `impute`](analysis/interpolation.md) along one dimension at a time |
| `using DataInterpolationsND` | `interpolate`, `upsample`, and `resample` over [several dimensions together](analysis/interpolation.md#Several-axes-at-once) |
| `using NaturalNeighbours` | `interpolate` with natural neighbors (Sibson interpolation) on a matrix |
| `using ContinuousWavelets` | [`waveletspectrogram`](@ref) |
| `using Optim, ForwardDiff` | [MAPPLE](analysis/peaks.md) refinement with `fit!` and uncertainty estimates with `vcov` and `stderror` |
| `using Distributions` | [Spike train simulation](analysis/spiketrains.md) with `gammarenewal`, `gammarenewal!`, and `pointprocess!` |
| `using Autocorrelations` | `fftacf`, `dotacf`, and [`msdist`](@ref) indexed by lag (`fftacf!` and `dotacf!` return plain vectors) |
| `using Bootstrap` | [Confidence intervals](analysis/stats.md#Bootstrap-confidence-intervals) with `bootstrapmean`, `bootstrapmedian`, and `bootstrapaverage` |
| `using ComplexityMeasures` | `StateSpaceSet(x)` for a labeled array |
| `using GeneralizedPhase` | `GeneralizedPhase.generalized_phase` for each variable of a regular series |
| `using CUDA` | `CuArray(x)` preserves the dimensions of a series and keeps the data on the GPU during `waveletspectrogram` |

## TimeseriesBase

`TimeseriesTools` re-exports `TimeseriesBase`.

| Load | Adds |
|:---|:---|
| `using JLD2` | [`.jld2` files](base/io.md) with `savetimeseries`, `loadtimeseries`, `loadtoolsarray`, and `toolsarray_typemap` |
| `using SciMLBase` or a solver such as `OrdinaryDiffEq` | [`Timeseries(sol)`](base/timeseries.md#From-differential-equation-solutions) for individual and ensemble solutions |

## Other packages

### TimeseriesMakie

Load `TimeseriesTools` for [plots of labeled arrays](../TimeseriesMakie/index.md), including
spike rasters and [`spectrumplot`](@ref TimeseriesMakie.spectrumplot).

### TimeseriesToolsSurrogates

Load `TimeseriesTools` to generate [surrogates](analysis/surrogates.md) of a `SpikeTrain`
or `ToolsArray` that retain the array type.

### TimeseriesFeatures

`StatsBase` enables `firstcrossingacf` and `RAD`. With `TimeseriesTools` loaded, `StatsBase`
is already loaded and `TimeseriesTools.timescale` is available. See [built-in features](analysis/featuresets.md#Built-in-features)
for the measures available with `StatsBase`, `DSP`, and `Associations`.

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

When two packages export different functions or types with the same name, an unqualified
call can throw an `UndefVarError`.

| Name | Also exported by |
|:---|:---|
| [`resample`](@ref) | `DSP` |
| [`downsample`](@ref) | `ComplexityMeasures` |
| [`interpolate`](@ref) | `NaturalNeighbours` |
| `name` | `ContinuousWavelets` |
| `width`, `Mixed` | Makie and its backends |

Qualify the name (`TimeseriesTools.resample`) or import the desired function explicitly.

```julia
using TimeseriesTools, DataInterpolations, DSP
using TimeseriesTools: resample
```

## Missing extensions

A `MethodError` often names the missing package in a hint at the end of the message.

```julia-repl
julia> using TimeseriesTools

julia> impute(Timeseries(randn(100), 0.0:0.01:0.99))
ERROR: MethodError: no method matching impute(::ToolsArray{Float64, 1, …})
The function `impute` exists, but no method is defined for this
combination of argument types.

Hint: calling `impute` requires the DataInterpolationsExt extension.
Run `using DataInterpolations` to enable it.
```

For calls without a hint, load `DSP` for filters with a specified cutoff, `Optim` and
`ForwardDiff` for MAPPLE refinement and uncertainty estimates, `JLD2` for `loadtoolsarray`,
or `TimeseriesFeatures` for `TimeseriesTools.timescale`.
