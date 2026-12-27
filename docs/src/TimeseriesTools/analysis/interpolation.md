```@meta
CurrentModule = TimeseriesTools
```

# Resampling and missing data

Each of these functions needs another package, which you load with `using`:

| Task | Function | Package |
|:---|:---|:---|
| Move a series to new time points | [`resample`](@ref) | `DataInterpolations` |
| Increase the sampling rate | [`upsample`](@ref) | `DataInterpolations` |
| Reduce the sampling rate | [`downsample`](@ref) | `DSP` |
| Fill missing values | [`impute`](@ref) | `DataInterpolations` |
| Evaluate a series between its samples | [`interpolate`](@ref) | `DataInterpolations` |

## New time points

`resample` fits a smooth curve through the samples and evaluates it at new time points, given as a
sampling period or as a vector of times. `upsample` multiplies the sampling rate by a factor.

```@example interp
using TimeseriesTools, DataInterpolations
t = 0:0.25:10
x = Timeseries(sinc.(t .- 5), t)
y1 = resample(x, 0.1)                 # one sample every 0.1
y2 = resample(x, [0.3, 2.7, 9.9])     # samples at these times
y3 = upsample(x, 4)                   # 4 times the sampling rate
samplingperiod(y1), times(y2), samplingperiod(y3)
```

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

- The input can be irregular, so `resample(x, 0.1)` also puts an irregular series on a regular
  grid.
- Each variable of a multivariate series is resampled separately.
- `resample` and `upsample` drop the name and the metadata of a series. Copy them to the result `y` with
  `rebuild(y; name = name(x), metadata = metadata(x))`.
- The units of the values are kept. New time points and sampling periods can have another unit of time:
  `resample(x, 100u"ms")` works for a series in seconds.
- Time points outside the series are extrapolated, which is rarely accurate.
- The default curve is an Akima spline. To use another, add its type from `DataInterpolations`:
  `resample(x, 0.1, LinearInterpolation)`. `ConstantInterpolation`, `QuadraticSpline`, and
  `CubicSpline` work too.
- For a B-spline, pass the degree and the rule for placing the knots, the points where the pieces join.
  With `DataInterpolations` 10, use `resample(x, 0.1, BSplineInterpolation, 3, :Average)`.
- `interpolate`, `resample`, `upsample`, and `impute` also accept a function of the values and times,
  such as `PCHIPInterpolation`. For a cubic Hermite spline, supply the slope at each sample in `du`
  and pass `(u, t; kwargs...) -> CubicHermiteSpline(du, u, t; kwargs...)` to `resample`.
- `DSP` exports another `resample`. With both packages loaded, write `TimeseriesTools.resample`
  (see [Names exported twice](../extensions.md#Names-exported-twice)).

`interpolate` returns the curve itself, to evaluate at any time:

```@example interp
curve = interpolate(x)
curve(5.1)
```

If the series has units, the curve still takes and returns plain numbers, in the same units.

## Lower sampling rates

A series sampled at 100 Hz can only represent frequencies up to 50 Hz, its Nyquist frequency.
Dropping samples does not remove faster components, but makes them look like slower ones, which is
called aliasing. `downsample` first filters the faster components out, and then keeps every `n`-th
sample. Components just above the new Nyquist frequency are weakened rather than removed.

This example reduces a series with tones at 3 Hz and 130 Hz from 1 kHz to 100 Hz:

```@example down
using TimeseriesTools, DSP
t = 0:0.001:4
x = Timeseries(sin.(2π * 3 .* t) .+ sin.(2π * 130 .* t), t)
y = downsample(x, 10)                      # filter, then keep 1 in 10
z = downsample(x, 10; antialias = false)   # only keep 1 in 10
samplingrate(x), samplingrate(y)
```

Without the filter, the 130 Hz tone turns up at 30 Hz, where it looks like a real 30 Hz tone:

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

Set `antialias = false` only to imitate a recording made at the lower rate. Resampling to a
coarser grid with `resample`, or indexing with `x[1:10:end]`, does not filter either.

`downsample` takes only whole numbers. To go from 250 Hz to 100 Hz, double the rate first:
`downsample(upsample(x, 2), 5)`.

## Missing values

Fill gaps before anything else, since a filter or a spectrum spreads a single `NaN` to the whole result.
`impute` fills `NaN`, `nothing`, and `missing` by interpolating over time:

```@example interp
t = 0:0.1:9.9
v = sin.(t)
v[30:35] .= NaN
g = Timeseries(v, t)
h = impute(g)
count(isnan, g), count(isnan, h)
```

`replace` lists what counts as missing: values, such as `-999`, or types, such as `Missing`:

```julia
impute(g; replace = [NaN, -999])
```

- Each variable of a multivariate series is filled separately.
- The default curve is an Akima spline, which can overshoot in a noisy series.
  `impute(g, LinearInterpolation)` draws a straight line across each gap instead.
- `impute` fills values, not times. If whole samples are missing, so that the times have gaps, put the series
  back on a regular grid with `resample`.
- Gaps at the start or end of a series are extrapolated, which is rarely accurate. To hold the nearest
  value instead, pass `extrapolation = DataInterpolations.ExtrapolationType.Constant`.

## Several axes at once

With `DataInterpolationsND` loaded, `resample`, `upsample`, and `interpolate` can treat all axes of
an array together, for example time and position. Since `DSP` is loaded by now, `resample` needs the
name of its package:

```@example interp
using DataInterpolationsND
X = Timeseries(rand(11, 9), 𝑡(0:0.5:5.0), Var(0:0.5:4.0))
Y = upsample(X, 2, LinearInterpolationDimension)
Z = TimeseriesTools.resample(X, (0:0.1:5, 0:1:4),
                             LinearInterpolationDimension)
size(X), size(Y), size(Z)
```

- The array must not have gaps. Fill them with `impute` first.
- `LinearInterpolationDimension` and `ConstantInterpolationDimension` pass through the samples.
  `BSplineInterpolationDimension` smooths them if its degree is above 1.
- A tuple gives one interpolation per axis, for example with different knots. All of them must have
  the same type; a mixed tuple throws an `ArgumentError`.

With `NaturalNeighbours` loaded, `interpolate` also accepts a matrix, and fits a natural-neighbor
(Sibson) interpolant to both axes together. It returns the interpolant and the scaling of each
axis, and evaluation needs both. `NaturalNeighbours` exports another `interpolate`, so write the
package name:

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
