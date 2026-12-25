```@meta
CurrentModule = TimeseriesMakie
```

# [TimeseriesMakie](https://www.github.com/brendanjohnharris/TimeseriesMakie.jl)

[TimeseriesMakie.jl](https://github.com/brendanjohnharris/TimeseriesMakie.jl) provides plotting recipes and visualization tools for time series data, using [Makie.jl](https://github.com/MakieOrg/Makie.jl).

## Installation

```julia
using Pkg
Pkg.add("TimeseriesMakie")
Pkg.add("CairoMakie") # Choose a Makie backend (CairoMakie, GLMakie, WGLMakie, etc.)
using TimeseriesMakie, CairoMakie
```

`TimeseriesMakie` needs Julia 1.11 or later. To plot labeled time series and spectra, add
`TimeseriesTools` too.

To improve the display of unitful exponents, you can enable fancy exponents with:
```julia
ENV["UNITFUL_FANCY_EXPONENTS"] = true
```

## What's in the box?

| Recipe | Draws |
|---|---|
| [`trajectory`](@ref) | a 2-D or 3-D path, coloured by speed, time, or your own values |
| [`shadows`](@ref) | projections of a 3-D path onto the enclosing axis panes |
| [`traces`](@ref) | the columns of a matrix, stacked or offset along `y` |
| [`trail`](@ref) | a path that fades into the past, for animation |
| [`kinetic`](@ref) | a path of varying width, by default as wide as the curve has room for |
| [`spikeraster`](@ref) | one marker per spike, over (time, neuron) |
| [`psth`](@ref) | a peri-stimulus time histogram of pooled spike times |
| [`ratemap`](@ref) | per-neuron firing rate as a heatmap |
| [`spectrumplot`](@ref) | a power spectrum, with its peaks optionally marked |
| [`plotspectrum`](@ref) | the same, on an axis whose log scales, limits, and labels are already set |

The [Recipes](recipes.md) page has an example of each; [Reference](reference.md) lists every
attribute.

## Plotting time series

With `TimeseriesTools` loaded, the recipes accept a labeled `ToolsArray`, and take the time or frequency
axis from its lookups:

- `kinetic`, `trail`, and `trajectory` draw a univariate series against time.
- `trail` and `trajectory` draw a series of three variables as a path in space, and `shadows` draws the
  projections of that path.
- `traces` draws one trace per variable of a multivariate series.
- `spikeraster`, `psth`, and `ratemap` take a `Bool` matrix over time and neuron. The neurons are
  numbered from 1, whatever their labels.
- `spectrumplot` and `plotspectrum` take a spectrum. They have no methods until `TimeseriesTools` is
  loaded.

Plotting a `ToolsArray` directly picks a sensible plot type too: `lines` for a series, `heatmap` for a
matrix, and `volume` for a three-dimensional array (with GLMakie or WGLMakie, since CairoMakie draws
no volumes).

### Series with units

`plot`, `lines`, and `kinetic` of a univariate series, [`plotspectrum`](@ref), and the spike recipes on a
labeled matrix accept units. Give the `binwidth` of `psth` in units of time, such as `0.1u"s"`. The
following throw an error:

- `traces`, `trail`, `trajectory`, and `shadows` of a series, if a plotted quantity has units
- `plot` of a matrix, if only the times have units
- `plot` and `lines` of a spectrum, and `spectrumplot` of a univariate one, if the frequencies have units

Strip the units first with `ustripall`:

```julia
using TimeseriesTools, Unitful, TimeseriesMakie, CairoMakie
X = Timeseries(cumsum(randn(200, 5); dims = 1), (0.05:0.05:10)u"s", 1:5)
traces(ustripall(X); spacing = :close)
```
