```@meta
CurrentModule = TimeseriesBase
```

# Sampling, windows, and derivatives

With these functions, you can read the sampling rate of a [time series](timeseries.md), repair its time axis,
cut it into windows, and compute derivatives:

| Task | Function |
|:---|:---|
| Read the times, the sampling rate, or the duration | [`times`](@ref), [`samplingrate`](@ref), [`duration`](@ref) |
| Put nearly regular times on a regular grid | [`regularize`](@ref) |
| Cut a series into windows | [`buffer`](@ref), [`window`](@ref) |
| Cut out a window around each event | [`align`](@ref) |
| Put neighboring samples in pairs, for example to average them | [`coarsegrain`](@ref) |
| Compute a derivative | [`centralderiv`](@ref) |
| Join series end to end | [`stitch`](@ref) |
| Merge the samples of two series by time | [`interlace`](@ref) |
| Make a delay embedding | [`delayembed`](@ref) |
| Average angles, such as phases | [`circularmean`](@ref) |
| Add to the metadata of a series | [`addmetadata`](@ref) |

## Sampling rate and duration

The time axis of a series determines its sampling rate, sampling period, Nyquist frequency, and duration:

```@example utils
using TimeseriesTools
t = 0.0:0.01:9.99
x = Timeseries(sin.(t), t)
samplingrate(x), samplingperiod(x), nyquist(x), duration(x)
```

- [`samplingrate`](@ref) returns the number of samples per unit of time, and [`samplingperiod`](@ref) the time
  between two samples.
- [`nyquist`](@ref) returns the Nyquist frequency: half the sampling rate, which is the highest frequency that
  the samples can represent.
- [`duration`](@ref) returns the time from the first sample to the last.

## Nearly regular times

If the times of a series are evenly spaced except for small errors, the series does not count as
[regular](timeseries.md#Regular-sampling). [`regularize`](@ref) fits a regular grid to the times, by least
squares, and uses the grid as the new time axis:

```@example utils
t = collect(0.0:0.1:9.9) .+ 1e-9 .* randn(100)   # small errors
j = Timeseries(randn(100), t)
j isa RegularTimeseries, regularize(j) isa RegularTimeseries
```

- If a time is further from the grid than `atol` (the absolute tolerance), `regularize` throws an error. The
  default is a millionth of the sampling period, or zero for dates.
- Rounded times need a larger `atol`, such as `atol = 1e-3` for times in seconds that are rounded to 1 ms.
- If you pass several arrays, `regularize` crops them to the range that all of them cover, and puts them on
  one shared grid. To treat each one separately, write `regularize.(recordings)`, with a dot.
- `regularize` replaces [`rectify`](@ref), [`rectifytime`](@ref), and [`matchdim`](@ref), which remain for
  existing code.

## Windows

[`buffer`](@ref) cuts a regular series into consecutive windows:

```@example utils
b = buffer(x, 100)               # windows of 100 samples
length(b), size(b[1]), times(b)[1:3]
```

[`window`](@ref) slides a window along the series, so the windows can overlap:

```@example utils
w = window(x, 100, 50)           # windows of 100 samples, sliding by 50
length(w)
```

- Both functions return a vector of shorter series, each labeled with the time at the center of its window.
- The windows keep all other dimensions of the series, such as variables and trials.
- If the last window is shorter than the others, it is dropped. To keep a short last window, pass
  `discard = false`.

## Windows around events

[`align`](@ref) cuts out a window around each event. The mean over these windows is the event-triggered
average:

```@example utils
using Statistics
events = times(x[𝑡 = Near([2.003, 5.007, 8.0])])  # the nearest samples
trials = align(x, events, (-0.505, 0.505))        # 0.5 s on either side
average = mean(trials)
length(trials), extrema(times(average))
```

The times in each window are relative to the event. Pass `zero = false` to keep the original times.

`mean` throws a `DimensionMismatch` unless all windows have the same relative times. To make sure of equal
windows:

- Move each event to the nearest sample, as `Near` does above.
- End the window half a sample past the last sample that you want: 0.505 above, instead of 0.5. Otherwise,
  rounding decides whether a sample on the edge is included.
- Leave out events that are too close to either end of the series for a full window.

## Averages of sample pairs

[`coarsegrain`](@ref) puts neighboring samples in pairs, along a new last dimension. The mean of each pair
gives a series with half the sampling rate:

```@example utils
C = coarsegrain(x; dims = 𝑡)
h = dropdims(mean(C; dims = 2); dims = 2)     # the mean of each pair
h = regularize(h)                             # the times as a range again
size(C), samplingrate(h)
```

Pass `dims = 𝑡` to pair in time only. By default, `coarsegrain` forms pairs along every dimension, so
neighboring variables are paired too. If the labels of the variables are not numbers, the default throws an
error.

## Derivatives

[`centralderiv`](@ref) estimates the derivative at each sample from the samples before and after:

```@example utils
dx = centralderiv(x)
dx[1:3]
```

Other functions use a different pair of samples, or return the difference per sample, without dividing by
the sampling period:

| Samples | Derivative | Difference |
|:---|:---|:---|
| Previous and next | [`centralderiv`](@ref) | [`centraldiff`](@ref) |
| Previous and current | [`leftderiv`](@ref) | [`leftdiff`](@ref) |
| Current and next | [`rightderiv`](@ref) | [`rightdiff`](@ref) |

- `centralderiv` and `centraldiff` also accept integers and ranges. For the other functions, convert these
  first, as in `leftderiv(float.(x))`.
- For angles, pass `grad = phasegrad`: the keyword `grad` replaces the subtraction by another function of two
  values, and [`phasegrad`](@ref) is the difference between two angles.
- Each function also has a form that overwrites the series, with a `!` at the end of its name, such as
  `centralderiv!`.
- If the time axis has units or dates, a derivative has other units than the series, so it cannot overwrite
  the series. `centralderiv!`, `leftderiv!`, and `rightderiv!` then throw an `ArgumentError`. Use the forms
  without `!`.
- Months and years have no fixed length, so a series with such a sampling period has no derivative.

## Joining series

[`stitch`](@ref) joins regular series end to end, on one continuous time axis. The sampling periods must be
equal.

- If the times are numbers, the new times start one sampling period after zero.
- If the times are `DateTime` values, the new times continue the calendar of the first series.

## Delay embedding

A delay embedding describes the state of a system by several samples of one series, a fixed delay apart.
[`delayembed`](@ref) returns a matrix with one such vector in each row:

```@example utils
E = delayembed(x, 3, 10)         # 3 samples, 10 sampling periods apart
dims(E)
```

Each row is labeled with the time of its last sample, and each column with its delay.

## Angles and phases

Angles wrap around after a full turn, so they need circular statistics:

- [`circularmean`](@ref), [`circularvar`](@ref), and [`circularstd`](@ref) return the mean, the variance, and
  the standard deviation of angles in radians.
- [`resultant`](@ref) treats each angle as a vector of length 1, and returns the mean of these vectors as a
  complex number.
- [`resultantlength`](@ref) returns the length of that mean: near 0 for angles that are spread evenly, and near
  1 for angles that are almost equal.
- [`phasegrad`](@ref) returns the difference between two angles.

## Reference

For [`spiketrain`](@ref) and [`spiketimes`](@ref), see [Spike trains](../analysis/spiketrains.md).

### Times and sampling

```@docs
times
step(::RegularTimeseries)
samplingrate
samplingperiod
nyquist
duration
Interval(::AbstractTimeseries)
```

### Regular grids

```@docs
regularize
rectify
rectifytime
matchdim
```

### Cutting and joining

```@docs
stitch
coarsegrain
buffer
window
delayembed
interlace
Dropdims
```

```@docs
align
```

### Differences

```@docs
centraldiff
centraldiff!
centralderiv
centralderiv!
leftdiff
leftdiff!
leftderiv
leftderiv!
rightdiff
rightdiff!
rightderiv
rightderiv!
```

### Circular statistics

```@docs
resultant
resultantlength
circularmean
circularvar
circularstd
phasegrad
```

### Metadata

```@docs
addrefdim
addmetadata
```
