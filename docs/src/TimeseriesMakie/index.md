```@meta
CurrentModule = TimeseriesMakie
```

# [TimeseriesMakie](https://www.github.com/brendanjohnharris/TimeseriesMakie.jl)

[TimeseriesMakie.jl](https://github.com/brendanjohnharris/TimeseriesMakie.jl) adds plots for time
series, spikes, and spectra to [Makie.jl](https://github.com/MakieOrg/Makie.jl). Each plot is a
*recipe*: a function that you call in the same way as `lines` or `heatmap` from Makie.

## Installation

Makie draws its figures through a second package, the backend, such as `CairoMakie`, `GLMakie`, or
`WGLMakie`. Install one of them together with `TimeseriesMakie`:

```julia
using Pkg
Pkg.add(["TimeseriesMakie", "CairoMakie"])
using TimeseriesMakie, CairoMakie
```

`TimeseriesMakie` needs Julia 1.11 or later. To plot labeled time series and spectra, add
`TimeseriesTools` too.

## Recipes

Each name in the table links to an example on the [Recipes](recipes.md) page.
[Reference](reference.md) lists every attribute, the Makie word for a keyword that changes a plot.

| Recipe | Draws |
|:---|:---|
| [`trajectory`](recipes.md#Trajectory) | a path in 2-D or 3-D, colored by speed, time, or your own values |
| [`shadows`](recipes.md#Shadows) | the projections of a 3-D path onto the panes of its axis |
| [`traces`](recipes.md#Traces) | the columns of a matrix, stacked or offset along `y` |
| [`trail`](recipes.md#Trail) | a path that fades into the past, for animations |
| [`kinetic`](recipes.md#Kinetic) | a path of varying width, by default as wide as the curve has room for |
| [`spikeraster`](recipes.md#Spike-raster) | one marker per spike, with time along `x` and one row per neuron |
| [`psth`](recipes.md#PSTH) | a peri-stimulus time histogram: the pooled spikes of all neurons over time |
| [`ratemap`](recipes.md#Rate-map) | the firing rate of each neuron over time, as a heatmap |
| [`spectrumplot`](recipes.md#Spectrum) | a power spectrum, with optional markers at its peaks |
| [`plotspectrum`](recipes.md#Spectrum) | the same, on an axis with log scales, limits, and labels already set |

## Plotting time series

With `TimeseriesTools` loaded, you can plot a labeled array (a `ToolsArray`), such as a series or a
spectrum, without passing its times or frequencies. They are read from the labels of the array.

`plot` chooses a type by the number of dimensions: `lines` for a series, `heatmap` for a matrix, and
`volume` for a three-dimensional array. Volumes need `GLMakie` or `WGLMakie`, since `CairoMakie`
draws none.

The recipes take these arrays:

| Array | Recipe | Result |
|:---|:---|:---|
| Univariate series | `kinetic`, `trail`, `trajectory` | a line against time |
| Series of three variables | `trail`, `trajectory` | a path in space |
| Series of three variables | `shadows` | the projections of that path |
| Multivariate series | `traces` | one trace per variable |
| `Bool` matrix over time and neuron | `spikeraster`, `psth`, `ratemap` | spikes or firing rates over time |
| Spectrum | `spectrumplot`, `plotspectrum` | power against frequency |

- The neurons of a `Bool` matrix are numbered from 1, whatever their labels.
- `spectrumplot` and `plotspectrum` have no methods until `TimeseriesTools` is loaded.

### Series with units

These plots accept units:

- `plot`, `lines`, and `kinetic` of a univariate series
- [`plotspectrum`](@ref)
- `spikeraster`, `psth`, and `ratemap` of a labeled matrix. Give the `binwidth` of `psth` in units of
  time, such as `0.1u"s"`.

The following plots throw an error:

- `traces`, `trail`, `trajectory`, and `shadows` of a series, if a plotted quantity has units
- `plot` of a matrix, if only the times have units
- `plot` and `lines` of a spectrum, and `spectrumplot` of a univariate spectrum, if the frequencies
  have units

For those, strip the units first with `ustripall`:

```julia
using TimeseriesTools, Unitful, TimeseriesMakie, CairoMakie
t = (0.05:0.05:10)u"s"
x = cumsum(randn(200, 5); dims = 1)       # five random walks
X = Timeseries(x, t, 1:5)
traces(ustripall(X); spacing = :close)
```

To write the exponents of units as superscripts, `m²` rather than `m^2`, set an environment variable:

```julia
ENV["UNITFUL_FANCY_EXPONENTS"] = true
```
