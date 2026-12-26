```@meta
CurrentModule = TimeseriesTools
```

# Extensions

An *extension* is a part of a package that Julia loads only after you load another package. Find the function
you need in the tables below, then install and load the package in the same row: for `bandpass`, write
`using DSP`.

Most analysis functions of `TimeseriesTools` need an extension. Large packages, such as `CUDA`, `Makie`, and
`DSP`, are therefore loaded only in the projects that use them.

## TimeseriesTools

| Load | Adds |
|:---|:---|
| `using DSP` | Filters: [`bandpass`](@ref), [`highpass`](@ref), [`lowpass`](@ref). Phase and amplitude: `DSP.hilbert` of a series, [`analyticphase`](@ref), [`analyticamplitude`](@ref), [`instantaneousfreq`](@ref), [`isoamplitude`](@ref). Lower sampling rates: [`downsample`](@ref). Joined segments: [`phasestitch`](@ref) |
| `using DataInterpolations` | New time points and missing values, along each axis separately: [`interpolate`](@ref), [`upsample`](@ref), [`resample`](@ref), [`impute`](@ref) |
| `using DataInterpolationsND` | One fit over several axes: [`interpolate`](@ref), [`upsample`](@ref), [`resample`](@ref) |
| `using NaturalNeighbours` | Natural-neighbor (Sibson) interpolation of a matrix: [`interpolate`](@ref) |
| `using ContinuousWavelets` | Wavelet spectrograms: [`waveletspectrogram`](@ref) |
| `using Optim, ForwardDiff` | Refined spectral fits with a [`MAPPLE`](@ref) model: [`fit!`](@ref). Uncertainties of the fitted parameters: [`vcov`](@ref), [`stderror`](@ref) |
| `using Distributions` | Simulated spike trains: [`gammarenewal`](@ref), [`gammarenewal!`](@ref), [`pointprocess!`](@ref) |
| `using Autocorrelations` | Autocorrelations as a series indexed by lag: `fftacf`, `dotacf` (`fftacf!` and `dotacf!` return a plain vector). Mean-squared displacements: [`msdist`](@ref) |
| `using Bootstrap` | Averages with bootstrap confidence intervals: [`bootstrapmean`](@ref), [`bootstrapmedian`](@ref), [`bootstrapaverage`](@ref) |
| `using ComplexityMeasures` | `StateSpaceSet(x)` of a labeled array, for the estimators of `ComplexityMeasures` |
| `using GeneralizedPhase` | `GeneralizedPhase.generalized_phase` of a regularly sampled series, for each variable separately |
| `using CUDA` | `CuArray(x)`, which moves a series to the GPU and keeps its dimensions. The `waveletspectrogram` of such a series stays on the GPU |

The extra package does not change how you call a function: `downsample(x, 4)` throws an error until `DSP` is
loaded, and works afterwards. The only exceptions are [names exported twice](#Names-exported-twice).

## TimeseriesBase

`using TimeseriesTools` also gives you the functions of `TimeseriesBase`, which has two extensions of its own:

| Load | Adds |
|:---|:---|
| `using JLD2` | `.jld2` files: [`savetimeseries`](@ref), [`loadtimeseries`](@ref). Stored arrays with custom dimension types that the current session does not define: [`loadtoolsarray`](@ref), [`toolsarray_typemap`](@ref) |
| `using SciMLBase`, or a solver package such as `OrdinaryDiffEq` | `Timeseries(sol)` of an [ODE solution](base/timeseries.md#From-differential-equation-solutions) or an `EnsembleSolution` |

## Other packages

### TimeseriesMakie

| Load | Adds |
|:---|:---|
| `using TimeseriesTools` | [Plots](../TimeseriesMakie/index.md) of labeled arrays: `plot` chooses `lines`, `heatmap`, or `volume`, and the spike recipes and [`spectrumplot`](@ref TimeseriesMakie.spectrumplot) accept such arrays |

### TimeseriesToolsSurrogates

| Load | Adds |
|:---|:---|
| `using TimeseriesTools` | [Surrogates](analysis/surrogates.md) (randomized copies of a series) that keep the type of the original: a `SpikeTrain` or a `ToolsArray` |

### TimeseriesFeatures

[Building feature sets](analysis/featuresets.md#Built-in-features) lists what each feature measures.
`TimeseriesTools` already loads `StatsBase`.

| Load | Adds |
|:---|:---|
| `using TimeseriesTools` | `TimeseriesTools.timescale`, the lag at which the [autocorrelation](analysis/stats.md#Autocorrelation) first crosses zero |
| `using StatsBase` | `AC`, `Partial_AC`, `firstcrossingacf`, `RAD`, `CR_RAD`, and `CR_RAD_raw` |
| `using DSP` | The feature `BandPower`, and the features of the analytic signal, such as `Analytic_Amplitude` |
| `using Associations` | The feature `MI_Kraskov_NN_20`, a mutual information |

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

Some packages export a name that `TimeseriesTools` also exports. With both loaded, Julia does not choose
between the two, and the name alone throws an `UndefVarError`:

| Name | Also exported by |
|:---|:---|
| [`resample`](@ref) | `DSP` |
| [`downsample`](@ref) | `ComplexityMeasures` |
| [`interpolate`](@ref) | `NaturalNeighbours` |
| `name` | `ContinuousWavelets` |
| `width`, `Mixed` | Makie and its backends |

Choose one of the two at the top of a script, or write `TimeseriesTools.resample` in each call:

```julia
using TimeseriesTools, DataInterpolations, DSP
using TimeseriesTools: resample
```

## Missing extensions

If you call a function of `TimeseriesTools` before you load the package it needs, Julia throws a
`MethodError`. For most functions, a hint at the end of the message names that package:

```julia-repl
julia> using TimeseriesTools

julia> impute(Timeseries(randn(100), 0.0:0.01:0.99))
ERROR: MethodError: no method matching impute(::ToolsArray{Float64, 1, …})
The function `impute` exists, but no method is defined for this
combination of argument types.

Hint: calling `impute` requires the DataInterpolationsExt extension.
Run `using DataInterpolations` to enable it.
```

These functions give no hint:

- `bandpass`, `highpass`, and `lowpass` need `DSP`.
- `fit!`, `vcov`, and `stderror` of a [`MAPPLE`](@ref) model need `Optim` and `ForwardDiff`.
- [`loadtoolsarray`](@ref) needs `JLD2`.
- `TimeseriesTools.timescale` needs `TimeseriesFeatures`.

Without a band, the three filters work even if `DSP` is not loaded: `bandpass(x)` returns `x` unchanged. In a
script, you can therefore make the filter optional.
