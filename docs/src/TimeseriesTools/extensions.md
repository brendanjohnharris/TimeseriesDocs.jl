```@meta
CurrentModule = TimeseriesTools
```

# Extensions

If you want to fill gaps in a recording with [`impute`](@ref), you'll need to install `DataInterpolations` as well as `TimeseriesTools`.
Loading both packages activates an *extension*, in this case the part of `TimeseriesTools` that implements `impute`.

```@example extensions
using TimeseriesTools, DataInterpolations
x = Timeseries([1.0, 2.0, NaN, 4.0, 5.0, 6.0], 0:5)
impute(x, LinearInterpolation)
```

## TimeseriesTools

Once you've loaded `TimeseriesTools`, use the command in the first column to enable the corresponding functions.

| Load | Functions |
|:---|:---|
| `using DSP` | [Filters and analytic signals](analysis/filtering.md) including `bandpass`, `highpass`, `lowpass`, `DSP.hilbert`, `analyticphase`, `analyticamplitude`, `instantaneousfreq`, `isoamplitude`, and `phasestitch`. Also [`downsample`](@ref) |
| `using DataInterpolations` | [`interpolate`](@ref), [`resample`](@ref), [`upsample`](@ref), and [`impute`](@ref) along one dimension |
| `using DataInterpolationsND` | `interpolate`, `resample`, and `upsample` over [several dimensions](analysis/interpolation.md#Several-axes-at-once) |
| `using NaturalNeighbours` | Natural neighbor interpolation of a matrix with `TimeseriesTools.interpolate` |
| `using ContinuousWavelets` | [`waveletspectrogram`](@ref) |
| `using Optim, ForwardDiff` | [`fit!`](@ref), [`vcov`](@ref), and [`stderror`](@ref) for [`MAPPLE`](@ref) |
| `using Distributions` | [`gammarenewal`](@ref), [`gammarenewal!`](@ref), and [`pointprocess!`](@ref) for spike trains |
| `using Autocorrelations` | `fftacf`, `dotacf`, and [`msdist`](@ref) indexed by lag |
| `using Bootstrap` | [`bootstrapmean`](@ref), [`bootstrapmedian`](@ref), and [`bootstrapaverage`](@ref) |
| `using ComplexityMeasures` | `StateSpaceSet(x)` for a labeled array |
| `using GeneralizedPhase` | `GeneralizedPhase.generalized_phase` for regularly sampled series |
| `using CUDA` | `CuArray(x)` to move a series to the GPU while keeping the dimensions |

## TimeseriesBase

`TimeseriesTools` also loads `TimeseriesBase`. Load `JLD2` for [saving and loading](base/io.md) `.jld2` files, including [`loadtoolsarray`](@ref) and [`toolsarray_typemap`](@ref).
Load `SciMLBase` for [`Timeseries(sol)`](base/timeseries.md#From-differential-equation-solutions) with a differential equation solution or an ensemble of solutions.

## Other packages

### TimeseriesMakie

With `TimeseriesTools` loaded you can [plot a labeled array](../TimeseriesMakie/index.md) and use `spectrumplot` and `plotspectrum`.

### TimeseriesToolsSurrogates

Load `TimeseriesTools` to make [surrogates](analysis/surrogates.md) of labeled arrays and spike trains.

### TimeseriesFeatures

`TimeseriesTools` loads `StatsBase`. With `TimeseriesFeatures` you then have access to `TimeseriesTools.timescale`, `firstcrossingacf`, and `RAD`.
See [Built-in features](analysis/featuresets.md#Built-in-features) for the features provided by `StatsBase`, `DSP`, and `Associations` extensions.

### Normalization

Load `DimensionalData` for `UnitEnergy` with a sampling period, `Unitful` for quantities, or `DataFrames` for data frames.
See [Normalization extensions](../Normalization/index.md#Extensions) for the restrictions on each method.

### MoreMaps

| Load | [Backend](../MoreMaps/backends.md) or [progress logger](../MoreMaps/progress.md) |
|:---|:---|
| `using Dagger` | `Daggermap` |
| `using OhMyThreads` | `OhMyThreaded` |
| `using Polyester` | `Polyestered` |
| `using ProgressLogging` | `ProgressLogger` |
| `using Term` | `TermLogger` |

`DimensionalData` also lets you [map over dimensions](../MoreMaps/expansion.md#Dimension-sweeps).

## Names exported twice

If you load both `DSP` and `TimeseriesTools`, which `resample` should Julia use?
You can always write `TimeseriesTools.resample`, or select the one you want when you load the packages.

```julia
using TimeseriesTools, DataInterpolations, DSP
using TimeseriesTools: resample
```

The same applies to these names.

| Name in `TimeseriesTools` | Also exported by |
|:---|:---|
| [`resample`](@ref) | `DSP` |
| [`downsample`](@ref) | `ComplexityMeasures` |
| [`interpolate`](@ref) | `NaturalNeighbours` |
| `name` | `ContinuousWavelets` |
| `width`, `Mixed` | `Makie` |

## Missing extensions

In a fresh Julia session, try calling `impute` before loading `DataInterpolations`.
Look at the end of the error message for a hint about the missing package.

```julia-repl
julia> using TimeseriesTools

julia> impute(Timeseries(randn(100), 0.0:0.01:0.99))
ERROR: MethodError: no method matching impute(::ToolsArray{Float64, 1, …})
The function `impute` exists, but no method is defined for this
combination of argument types.

Hint: calling `impute` requires the DataInterpolationsExt extension.
Run `using DataInterpolations` to enable it.
```

Some functions, including `bandpass`, `highpass`, `lowpass`, `fit!` for `MAPPLE`, `loadtoolsarray`, and `TimeseriesTools.timescale`, don't give this hint.
