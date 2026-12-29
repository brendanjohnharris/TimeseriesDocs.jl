```@meta
CurrentModule = TimeseriesTools
```

# Resampling and missing data

## New time points

With `DataInterpolations` loaded, [`resample`](@ref) fits an Akima spline to each variable
of a time series with increasing times. Pass a sampling period for a regular grid, even if the original times are
irregular, or a vector of times at which to evaluate the spline. To multiply the sampling
rate by a fixed factor, use [`upsample`](@ref).

```@example interp
using TimeseriesTools, DataInterpolations
t = 0:0.25:10
x = Timeseries(sinc.(t .- 5), t)
y1 = resample(x, 0.1)                 # one sample every 0.1
y2 = resample(x, [0.3, 2.7, 9.9])     # samples at these times
y3 = upsample(x, 4)                   # 4 times the sampling rate
samplingperiod(y1), times(y2), samplingperiod(y3)
```

The crosses show the three values of `y2` on the same spline used to compute `y3`.

```@example interp
using CairoMakie, TimeseriesMakie
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Time")
lines!(ax, y3; label = "upsample(x, 4)")
scatter!(ax, x; markersize = 12, label = "x")
scatter!(ax, y2; marker = :xcross, markersize = 16,
         label = "resample(x, times)")
axislegend(ax)
fig
```

Both functions preserve the units of the values and convert the requested times to the
units of the time axis. To restore the name and metadata, use
`rebuild(y; name = name(x), metadata = metadata(x))`.

Use [`interpolate`](@ref) to evaluate the spline at individual time points. For a time
axis with units, the spline accepts times with units or numbers in the original time
unit and returns plain numbers.

```@example interp
curve = interpolate(x)
curve(5.1)
```

### Choice of interpolant

`resample(x, 0.1, LinearInterpolation)` uses straight lines between samples. The last
argument can be an interpolation type or function from `DataInterpolations`.
`interpolate`, `upsample`, and `impute` accept the same choices.

For a B-spline, specify the degree and the rule for placing the knots, as in
`resample(x, 0.1, BSplineInterpolation, 3, :Average)` with `DataInterpolations` 10.
For a cubic Hermite spline with known slopes `du`, pass
`(u, t; kwargs...) -> CubicHermiteSpline(du, u, t; kwargs...)`.

## Lower sampling rates

At 100 Hz, samples of a 130 Hz tone are indistinguishable from samples of a 30 Hz tone.
To suppress this alias, [`downsample`](@ref) filters the series before taking every tenth
sample of the 1 kHz recording. Load `DSP` for this step.

```@example down
using TimeseriesTools, DSP
t = 0:0.001:4
x = Timeseries(sin.(2π * 3 .* t) .+ sin.(2π * 130 .* t), t)
y = downsample(x, 10)                      # filter, then keep 1 in 10
z = downsample(x, 10; antialias = false)   # only keep 1 in 10
samplingrate(x), samplingrate(y)
```

With `antialias = false` (dashed), the 30 Hz peak appears alongside the original 3 Hz peak.

```@example down
using CairoMakie, TimeseriesMakie
fig = Figure()
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power",
          yscale = log10)
lines!(ax, powerspectrum(y, 1.0); label = "antialias = true")
lines!(ax, powerspectrum(z, 1.0); label = "antialias = false",
       linestyle = :dash)
axislegend(ax)
fig
```

The filter attenuates frequencies above the new Nyquist frequency (50 Hz), with some
power remaining just above the cutoff. Neither `x[1:10:end]` nor `resample` on a coarser
grid applies this filter.

`downsample` takes a positive integer factor. To go from 250 Hz to 100 Hz, use
`downsample(upsample(x, 2), 5)`. Since `DSP` also exports `resample`, qualify
[`TimeseriesTools.resample`](../extensions.md#Names-exported-twice) when both packages are loaded.

## Missing values

A single `NaN` can invalidate an entire spectrum. With `DataInterpolations` loaded,
[`impute`](@ref) interpolates across `NaN`, `nothing`, and `missing` in each variable,
keeping the original times. If time points are missing too, use `resample` to restore
the grid.

```@example interp
t = 0:0.1:9.9
v = sin.(t)
v[30:35] .= NaN
g = Timeseries(v, t)
h = impute(g)
count(isnan, g), count(isnan, h)
```

Use `replace` to specify the values or types that mark a gap.

```julia
impute(g; replace = [NaN, -999])
```

If the Akima spline overshoots, try `impute(g, LinearInterpolation)`.
By default, the interpolant extrapolates beyond the first and last observations.
To hold the nearest observed value there, pass
`extrapolation = DataInterpolations.ExtrapolationType.Constant`.

## Several axes at once

`DataInterpolationsND` fits a single interpolant across all dimensions of a complete
array. Fill any gaps with `impute` first.

```@example interp
using DataInterpolationsND
X = Timeseries(rand(11, 9), 𝑡(0:0.5:5.0), Var(0:0.5:4.0))
Y = upsample(X, 2, LinearInterpolationDimension)
Z = TimeseriesTools.resample(X, (0:0.1:5, 0:1:4),
                             LinearInterpolationDimension)
size(X), size(Y), size(Z)
```

`LinearInterpolationDimension` and `ConstantInterpolationDimension` reproduce the
samples, whereas `BSplineInterpolationDimension` smooths the data for degrees above 1.
A tuple can specify different knots for each axis, but mixing interpolation types
throws an `ArgumentError`.

For natural-neighbor interpolation of a matrix, load `NaturalNeighbours`. Both packages
export `interpolate`. `TimeseriesTools.interpolate` returns the interpolant and the
scaling of the axes (`N`), which you pass back when evaluating the interpolant.

```julia
using NaturalNeighbours
itp, N = TimeseriesTools.interpolate(X)
itp(𝑡(0:0.1:5), Var(0:0.25:4), N)      # a new, finer grid
```

## Reference

```@docs
interpolate
upsample
resample
downsample
impute
```
