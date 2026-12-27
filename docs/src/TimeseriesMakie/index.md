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
| Vector of spike trains | `spikeraster` | one row of spikes per train |
| Spike train | `psth` | firing rate over time |
| Spectrum | `spectrumplot`, `plotspectrum` | power against frequency |

- The neurons of a `Bool` matrix are numbered from 1, whatever their labels.
- `spectrumplot` and `plotspectrum` have no methods until `TimeseriesTools` is loaded.

### Series with units

These plots accept units:

- `plot`, `lines`, `kinetic`, `trail`, and `trajectory` of a univariate series, and `traces` of a
  multivariate series. All of them except `trajectory` show the units on the axes.
- [`plotspectrum`](@ref)
- `spikeraster` of a vector of [spike trains](../TimeseriesTools/analysis/spiketrains.md), and `psth` of a
  single train
- `spikeraster`, `psth`, and `ratemap` of a labeled matrix

If you set the `binwidth` of `psth`, give it a unit of time too, such as `0.1u"s"`.

The following plots throw an error:

- `trail`, `trajectory`, and `shadows` of a series of three variables, if the values have units
- `spikeraster` of vectors of spike times with units. Strip each vector, as in
  `spikeraster(ustripall.(spikes))`, or pass spike trains, which can have units.
- `plot` of a matrix, if the times or the labels have units, but not the values
- `plot` and `lines` of a spectrum, and `spectrumplot` of a univariate spectrum, if the frequencies are in
  `s^-1` or `ms^-1`, the units that `spectrum` uses. By default, Makie cannot draw an axis in these units, but
  one in `Hz` or `kHz` works.

For those, strip the units first with `ustripall`:

```julia
using TimeseriesTools, Unitful, TimeseriesMakie, CairoMakie
t = (0.05:0.05:10)u"s"
x = cumsum(randn(200, 3); dims = 1)u"m"   # a random walk in space
X = Timeseries(x, t, [:x, :y, :z])
trajectory(ustripall(X))
```

To write the exponents of units as superscripts, `m²` rather than `m^2`, set an environment variable:

```julia
ENV["UNITFUL_FANCY_EXPONENTS"] = true
```
