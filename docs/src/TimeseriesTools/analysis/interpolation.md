```@meta
CurrentModule = TimeseriesTools
```

# Resampling and missing data

## New time points

[`resample`](@ref) fits a curve through the samples of a time series and evaluates the curve at new times.
With `DataInterpolations` loaded, specify either a sampling period or a vector of times.
To increase the sampling rate by a fixed factor, use [`upsample`](@ref).

```@example interp
using TimeseriesTools, DataInterpolations
t = 0:0.25:10
x = Timeseries(sinc.(t .- 5), t)
y1 = resample(x, 0.1)                 # one sample every 0.1
y2 = resample(x, [0.3, 2.7, 9.9])     # samples at these times
y3 = upsample(x, 4)                   # 4 times the sampling rate
samplingperiod(y1), times(y2), samplingperiod(y3)
```

The original samples are 0.25 s apart. The new spacing is 0.1 s in `y1` and 0.0625 s in `y3`.
Plot `y3` as a curve through the original samples, with crosses at the three times specified for `y2`.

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

The crosses lie on the same curve, an Akima spline by default.
For a multivariate series, `resample` fits a separate spline to each variable.
The input times can be irregular as long as they are in increasing order.

Use [`interpolate`](@ref) to evaluate the spline at individual times.
Here we give the series units of volts and seconds.

```@example interp
using Unitful
voltage = Timeseries(parent(x) * u"V", t * u"s")
curve = interpolate(voltage)
curve(5.1), curve(5100u"ms")
```

Both calls give the voltage at 5.1 s as a plain number.
The spline converts times with units to seconds and interprets plain numbers as seconds.

`resample` and `upsample` retain the voltage units.
A new sampling period can also have units, e.g., `resample(voltage, 100u"ms")`.
To restore the name and metadata of `x` on a result `y`, use `rebuild(y; name = name(x), metadata = metadata(x))`.

### Choice of interpolant

For straight lines between samples, use `resample(x, 0.1, LinearInterpolation)`.
The third argument can be an interpolation type or function from `DataInterpolations`, such as `CubicSpline` or `PCHIPInterpolation`.
`interpolate`, `upsample`, and `impute` accept the same choices.

For a B-spline, specify the degree and the rule for placing the knots where the pieces join.
With `DataInterpolations` 10, use `resample(x, 0.1, BSplineInterpolation, 3, :Average)`.
For a cubic Hermite spline with known slopes `du`, pass `(u, t; kwargs...) -> CubicHermiteSpline(du, u, t; kwargs...)` as the third argument.

## Lower sampling rates

Taking every tenth sample of a 1 kHz recording reduces the sampling rate to 100 Hz.
At this rate, samples of a 130 Hz tone are indistinguishable from samples of a 30 Hz tone.
This effect is called *aliasing*.

Load `DSP` to use [`downsample`](@ref), which applies a low-pass filter before taking every tenth sample.
To simulate sampling at the lower rate without filtering, set `antialias = false`.

```@example down
using TimeseriesTools, DSP
t = 0:0.001:4
x = Timeseries(sin.(2π * 3 .* t) .+ sin.(2π * 130 .* t), t)
y = downsample(x, 10)                      # filter, then keep 1 in 10
z = downsample(x, 10; antialias = false)   # only keep 1 in 10
samplingrate(x), samplingrate(y)
```

The sampling rate drops from 1 kHz in `x` to 100 Hz in both `y` and `z`. Compare the spectra of `y` and `z` at 3 and 30 Hz.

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

Both spectra have a peak at 3 Hz.
Without filtering (dashed line), the peak at 30 Hz is equally high.
The filter suppresses frequencies above half the new sampling rate (the Nyquist frequency, 50 Hz here), leaving a much smaller peak at 30 Hz.

Neither `x[1:10:end]` nor `resample` on a coarser grid applies this filter.
Since [`DSP` also exports `resample`](../extensions.md#Names-exported-twice), write `TimeseriesTools.resample` when both packages are loaded.

`downsample` takes a positive integer factor.
For a noninteger ratio, combine `upsample` and `downsample`.
For example, `downsample(upsample(y, 2), 5)` reduces the sampling rate of `y` from 100 Hz to 40 Hz.

## Missing values

A single `NaN` can invalidate a whole spectrum.
With `DataInterpolations` loaded, [`impute`](@ref) fills gaps in each variable by interpolating across `NaN`, `nothing`, and `missing`.
If the times themselves are missing, use `resample` to restore a regular grid.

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

Use the positions of the gaps in `g` to mark the interpolated values in `h`.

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

The red crosses follow the sine wave on either side of the trough.
If the spline overshoots in a gap, use `impute(g, LinearInterpolation)`.

You can specify the values or types that mark gaps with `replace`.
For example, a file may use both `NaN` and −999 for missing values.

```@example interp
impute(g; replace = [NaN, -999])[30]
```

By default, `impute` and `resample` extrapolate beyond the first and last observations.
To hold the nearest observed value at either end, pass `extrapolation = DataInterpolations.ExtrapolationType.Constant`.

## Several axes at once

Use `DataInterpolationsND` to interpolate along several axes together, such as time and position.
The array must be complete, so fill gaps with `impute` first.
To specify the new grid, pass a tuple with one vector of coordinates per axis.

```@example interp
using DataInterpolationsND
X = Timeseries(rand(11, 9), 𝑡(0:0.5:5.0), Var(0:0.5:4.0))
Y = upsample(X, 2, LinearInterpolationDimension)
Z = TimeseriesTools.resample(X, (0:0.1:5, 0:1:4),
                             LinearInterpolationDimension)
size(X), size(Y), size(Z)
```

`upsample` halves the spacing along both axes in `Y`.
In `Z`, the time axis has more samples and the position axis has fewer.

`LinearInterpolationDimension` and `ConstantInterpolationDimension` reproduce the samples.
`BSplineInterpolationDimension` smooths the data for degrees above one.
You can specify different knots for each axis in a tuple, but mixing interpolation types throws an `ArgumentError`.

For natural-neighbor interpolation of a matrix, load `NaturalNeighbours`.
`NaturalNeighbours` and `TimeseriesTools` both export `interpolate`. `TimeseriesTools.interpolate` returns the interpolant and the scaling of the axes (`N`).
Pass `N` back when evaluating the interpolant.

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
