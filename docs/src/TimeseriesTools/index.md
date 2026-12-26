```@meta
CurrentModule = TimeseriesTools
```

# [TimeseriesTools.jl](https://www.github.com/brendanjohnharris/TimeseriesTools.jl)

`TimeseriesTools` is the main package of the `Timeseries*` family: a data type for time series, and the
functions that analyze such series.

## Installation

```julia
using Pkg
Pkg.add("TimeseriesTools")
```

`TimeseriesTools` needs Julia 1.11 or later.

## Packages

`using TimeseriesTools` also gives you the functions of the packages marked "yes" in this table. For example,
`dims`, `lookup`, and the selectors `At`, `Near`, and `..` come from `DimensionalData`. The other packages are
separate: install and load them yourself.

| Contents | Package | Included |
|:---|:---|:---|
| [Labeled arrays](base/arrays.md) | [`DimensionalData`](https://github.com/rafaqz/DimensionalData.jl) | yes |
| [Time series](base/timeseries.md), [spectrum arrays](base/spectra.md), [sampling, windows, and derivatives](base/utils.md), and [files](base/io.md) | [`TimeseriesBase`](https://github.com/brendanjohnharris/TimeseriesBase.jl) | yes |
| [Spectra](analysis/spectra.md), [spectral fits](analysis/peaks.md), and [spike trains](analysis/spiketrains.md) | `TimeseriesTools` | yes |
| [Normalization](../Normalization/index.md) | [`Normalization`](https://github.com/brendanjohnharris/Normalization.jl) | yes |
| [Features](analysis/features.md) that describe a series by a short vector, for example for classification | `Catch22`, `CatchaMouse16`, `PyHCTSA`, and `TimeseriesFeatures` | no |
| [Surrogate data](analysis/surrogates.md): randomized copies of spike trains, multivariate series, and N-dimensional arrays | `TimeseriesToolsSurrogates` | no |
| [Plots](../TimeseriesMakie/index.md) of series, spectra, spike rasters, and trajectories | `TimeseriesMakie` | no |

Some functions of `TimeseriesTools` work only after you load another package, so that `TimeseriesTools`
itself stays light to load. For example, filters need `DSP`. Other examples are wavelets, resampling,
point processes, and the bootstrap: see [Extensions](extensions.md).

## Next pages

- [Tutorial](tutorial.md): make a time series, compute its spectrum, resample it, filter it, and plot the
  results.
- [Time series](base/timeseries.md): make a series from your own values and times.
- [Feature extraction](analysis/features.md): describe series by a few numbers, and classify them.
- [TimeseriesMakie](../TimeseriesMakie/index.md): plot time series, spectra, spike rasters, and
  trajectories.
