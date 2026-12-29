```@meta
CurrentModule = TimeseriesBase
```

# Sampling, windows, and derivatives

## Sampling rate and duration

A [regular series](timeseries.md#Regular-sampling) of 1,000 samples spans 999 sampling periods,
since [`duration`](@ref) measures the time between the first and last samples.

```@example utils
using TimeseriesTools
t = 0.0:0.01:9.99
x = Timeseries(sin.(t), t)
samplingrate(x), samplingperiod(x), nyquist(x), duration(x)
```

The Nyquist frequency is half the sampling rate, here 50 Hz if the times are in seconds.

## Nearly regular times

[`regularize`](@ref) replaces nearly evenly spaced time points with a range fitted by
least squares, leaving the sampled values unchanged.

```@example utils
t = collect(0.0:0.1:9.9) .+ 1e-9 .* randn(100)   # small errors
j = Timeseries(randn(100), t)
j isa RegularTimeseries, regularize(j) isa RegularTimeseries
```

By default, `regularize` throws an `ArgumentError` if any time differs from the fitted
grid by more than a millionth of the sampling period (zero for [dates](dates.md#Slightly-irregular-times)).
For times in seconds rounded to milliseconds, try `atol = 1e-3`.

`regularize(recordings)` crops a vector of series to their common time interval and
fits a shared grid. Use `regularize.(recordings)` to fit each series separately.

## Windows

[`buffer`](@ref) divides a regular series into windows of `n` samples.
The optional third argument specifies the overlap in samples (default 0).

```@example utils
b = buffer(x, 100)               # windows of 100 samples
length(b), size(b[1]), times(b)[1:3]
```

In [`window`](@ref), the third argument specifies the step between windows.
Here each window overlaps the previous one by 50 samples.

```@example utils
w = window(x, 100, 50)           # windows of 100 samples, sliding by 50
length(w)
```

Both functions return a vector of series labeled by the mean time of each window.
Each window retains the other dimensions, including variables and trials.
Pass `discard = false` to keep incomplete windows at the end.

## Windows around events

For an event-triggered average, use [`align`](@ref) to extract a window around each
event, then average the windows.

```@example utils
using Statistics
events = times(x[𝑡 = Near([2.003, 5.007, 8.0])])  # the nearest samples
trials = align(x, events, (-0.505, 0.505))        # 0.5 s on either side
average = mean(trials)
length(trials), extrema(times(average))
```

`mean` throws a `DimensionMismatch` if the windows have different relative times.
Choose the nearest sample to each event with `Near` and exclude events too close
to either end of the recording for a full window. Here the limits extend half a
sampling period beyond ±0.5 s to include both endpoints despite rounding.

To keep the original time points in each window, pass `zero = false` to `align`.

## Averages of sample pairs

[`coarsegrain`](@ref) groups adjacent samples along a new last dimension.
Averaging over that dimension halves the sampling rate.

```@example utils
C = coarsegrain(x; dims = 𝑡)
h = dropdims(mean(C; dims = 2); dims = 2)     # the mean of each pair
h = regularize(h)                             # the times as a range again
size(C), samplingrate(h)
```

Specify `dims = 𝑡` to pair samples only in time. By default, `coarsegrain` pairs
neighbors along every dimension and averages their labels, which fails for
nonnumeric variable names.

## Derivatives

[`centralderiv`](@ref) estimates the derivative from the samples on either side of each
interior point and repeats the nearest estimate at each end.

```@example utils
dx = centralderiv(x)
dx[1:3]
```

The derivative is the difference per sample divided by the sampling period.

| Samples | Derivative | Difference |
|:---|:---|:---|
| Previous and next | [`centralderiv`](@ref) | [`centraldiff`](@ref) |
| Previous and current | [`leftderiv`](@ref) | [`leftdiff`](@ref) |
| Current and next | [`rightderiv`](@ref) | [`rightdiff`](@ref) |

For angles in radians, pass `grad = phasegrad` to wrap differences into ``[-\pi,\pi)``.
The `grad` keyword accepts any function of two values in place of subtraction.

`centralderiv` and `centraldiff` accept ranges and integer data. For the left and right
differences and derivatives, use a floating-point array, as in `leftderiv(float.(x))`.

The forms ending in `!` overwrite the input. If the time axis has units or dates, use
the derivative without `!`, since the change in units makes the in-place method throw
an `ArgumentError`. Calendar periods of variable length have no fixed time step for differentiation.

## Joining series

[`stitch`](@ref) concatenates regular series with the same sampling period and matching
variable labels. The new time axis starts one sampling period after zero, except for
[calendar dates](dates.md#Dates-and-durations). To merge two univariate series in
time order, use [`interlace`](@ref).

## Delay embedding

[`delayembed`](@ref) represents each state by a row of samples separated by a fixed delay.

```@example utils
E = delayembed(x, 3, 10)         # 3 samples, 10 sampling periods apart
dims(E)
```

The row label is the time of the last sample, so the delays along the columns end at zero.

## Angles and phases

For angles in radians, [`resultant`](@ref) averages the corresponding complex unit vectors.
The angle of the mean vector gives the [`circularmean`](@ref), while [`resultantlength`](@ref)
approaches one for coincident angles and zero for angles spread uniformly around the circle.

## Reference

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
