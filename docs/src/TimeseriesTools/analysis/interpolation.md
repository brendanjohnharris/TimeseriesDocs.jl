```@meta
CurrentModule = TimeseriesTools
```

# Resampling and missing data

Suppose you've recorded a signal every quarter of a second and you'd like a value every tenth of a second.
You can use [`resample`](@ref) to interpolate between your measurements.

## New time points

First load `DataInterpolations`. You can give `resample` either a sampling period or the individual times you're interested in.
If you know the factor by which you want to increase the sampling rate, use [`upsample`](@ref).

```@example interp
using TimeseriesTools, DataInterpolations
t = 0:0.25:10
x = Timeseries(sinc.(t .- 5), t)
y1 = resample(x, 0.1)                 # one sample every 0.1
y2 = resample(x, [0.3, 2.7, 9.9])     # samples at these times
y3 = upsample(x, 4)                   # 4 times the sampling rate
samplingperiod(y1), times(y2), samplingperiod(y3)
```

Let's plot the original measurements as dots and mark the three samples in `y2` with crosses.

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

The curve through the points is an Akima spline by default.
To join the dots with straight lines, use `resample(x, 0.1, LinearInterpolation)`.

If you'd like to evaluate the curve yourself, you can get it with [`interpolate`](@ref).
Let's give our measurements units this time.

```@example interp
using Unitful
voltage = Timeseries(parent(x) * u"V", t * u"s")
curve = interpolate(voltage)
curve(5.1), curve(5100u"ms")
```

The curve converts milliseconds to seconds and returns plain numbers.
`resample` and `upsample` put the units back on the values.
To also copy the name and metadata to a result `y`, use `rebuild(y; name = name(x), metadata = metadata(x))`.

You can use irregularly spaced measurements as long as the times are in increasing order.
For a multivariate series, each variable is interpolated separately.

## Lower sampling rates

What happens if we just take every tenth sample of a recording at 1 kHz?
Our new sampling rate is 100 Hz, so the highest frequency we can represent is 50 Hz.
A tone at 130 Hz will appear at 30 Hz, an effect called *aliasing*.

With `DSP` loaded, [`downsample`](@ref) applies a low-pass filter before taking every tenth sample.

```@example down
using TimeseriesTools, DSP
t = 0:0.001:4
x = Timeseries(sin.(2π * 3 .* t) .+ sin.(2π * 130 .* t), t)
y = downsample(x, 10)                      # filter, then keep 1 in 10
z = downsample(x, 10; antialias = false)   # only keep 1 in 10
samplingrate(x), samplingrate(y)
```

Compare the heights of the two peaks at 30 Hz with and without the filter.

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

Resampling onto a coarser grid with `resample` doesn't apply this filter.
`downsample` requires a positive integer factor.
To go from 250 Hz to 100 Hz, double the sampling rate first, then divide it by five as in `downsample(upsample(x, 2), 5)`.

## Missing values

Use `resample` to get back to a regular grid when some of the times themselves are missing.
If you have all the times but some values are missing, use [`impute`](@ref) with `DataInterpolations`.
Let's fill two gaps in a sine wave.

```@example interp
using TimeseriesTools, DataInterpolations
t = 0:0.1:9.9
v = sin.(t)
v[30:38] .= NaN
v[60:63] .= NaN
g = Timeseries(v, t)
h = impute(g)
count(isnan, g), count(isnan, h)
```

We can use the positions of the `NaN` values in `g` to mark the new values with crosses.

```@example interp
using CairoMakie, TimeseriesMakie
gaps = isnan.(parent(g))
fig = Figure()
ax = Axis(fig[1, 1])
lines!(ax, h; color = (:gray, 0.6), label = "impute")
scatter!(ax, g; markersize = 7, label = "data")
scatter!(ax, collect(times(g))[gaps], parent(h)[gaps];
         color = :crimson, marker = :xcross, label = "filled")
axislegend(ax; position = :lb)
fig
```

`impute` fills `NaN`, `nothing`, and `missing` by default.
If your data file uses a special value to indicate missing measurements, you can specify it with `replace`.

```@example interp
impute(g; replace = [NaN, -999])[30]
```

As with `resample`, you can pass `LinearInterpolation` if the default spline overshoots.
Both functions extrapolate beyond the available measurements.
To hold the nearest value in a gap at either end, set `extrapolation = DataInterpolations.ExtrapolationType.Constant`.

## Several axes at once

For measurements at different positions you might want to interpolate in both time and space.
`DataInterpolationsND` lets you specify a new grid with a tuple of coordinates, one per axis.
Fill any gaps first.

```@example interp
using DataInterpolationsND
X = Timeseries(rand(11, 9), 𝑡(0:0.5:5.0), Var(0:0.5:4.0))
Y = upsample(X, 2, LinearInterpolationDimension)
Z = TimeseriesTools.resample(X, (0:0.1:5, 0:1:4),
                             LinearInterpolationDimension)
size(X), size(Y), size(Z)
```

Here we've written `TimeseriesTools.resample` because [`DSP` also exports `resample`](../extensions.md#Names-exported-twice).

Linear and constant interpolation both pass through the original samples.
`BSplineInterpolationDimension` smooths the data for degrees above one.
If you supply a tuple of interpolation methods, they must all have the same type.

For a matrix you can also use natural-neighbor interpolation.
Pass the axis scalings `N` returned by `TimeseriesTools.interpolate` when you evaluate the interpolant.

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
