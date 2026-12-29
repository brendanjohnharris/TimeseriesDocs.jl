```@meta
CurrentModule = TimeseriesBase
```

# Sampling, windows, and derivatives

## Sampling rate and duration

The sampling period is the time between successive samples of a [regular series](timeseries.md#Regular-sampling).
Here we sample a sine wave 100 times per second.

```@example utils
using TimeseriesTools
t = 0.0:0.01:9.99
x = Timeseries(sin.(t), t)
samplingrate(x), samplingperiod(x), nyquist(x), duration(x)
```

The sampling period is 0.01 s and the Nyquist frequency is half the sampling rate, or 50 Hz.
[`duration`](@ref) measures the time from the first sample to the last.
The 1,000 samples span 999 intervals, giving a duration of 9.99 s.

## Nearly regular times

For times that differ slightly from a regular grid, [`regularize`](@ref) fits a range by least squares.
The fit changes the time labels and leaves the sampled values unchanged.

```@example utils
using Random
Random.seed!(0)
t = collect(0.0:0.1:9.9) .+ 1e-9 .* randn(100)   # small errors
j = Timeseries(randn(100), t)
j isa RegularTimeseries, regularize(j) isa RegularTimeseries
```

The errors in `t` are within the default tolerance of one millionth of the fitted sampling period.
For [dates](dates.md#Slightly-irregular-times), the default is zero.
`regularize` throws an `ArgumentError` if any time differs from the grid by more than the tolerance.
For times in seconds rounded to milliseconds, you can allow a deviation of 1 ms with `atol = 1e-3`.

Given a vector of series, `regularize(recordings)` crops the series to their common time interval and fits a shared grid.
Use `regularize.(recordings)` to fit each series separately.

## Windows

To divide the sine wave into consecutive one-second windows, pass the number of samples per second to [`buffer`](@ref).

```@example utils
b = buffer(x, 100)               # windows of 100 samples
length(b), size(b[1]), times(b)[1:3]
```

The result is a vector of ten shorter series, each labeled with the time at its center.
The first window runs from 0 to 0.99 s, so its center is at 0.495 s.

For overlapping windows, use [`window`](@ref), whose third argument is the step in samples.
A step of 50 samples moves the window by half a second.

```@example utils
w = window(x, 100, 50)           # windows of 100 samples, sliding by 50
length(w)
```

The series now contains 19 full windows.
In `buffer` the third argument specifies the overlap in samples, which defaults to zero.
Both functions preserve the other dimensions, such as variables and trials.
Pass `discard = false` to keep incomplete windows at the end.

## Windows around events

An event-triggered average is the mean of windows centered on a set of events.
Here we select the sample nearest to each of three events with `Near` and use [`align`](@ref) to extract half a second on either side.

```@example utils
using Statistics
events = times(x[𝑡 = Near([2.003, 5.007, 8.0])])  # the nearest samples
trials = align(x, events, (-0.505, 0.505))        # 0.5 s on either side
average = mean(trials)
length(trials), extrema(times(average))
```

The average runs from −0.5 to 0.5 s, with the event at time zero.
To keep the original sample times in each window, pass `zero = false` to `align`.

!!! note
    `mean` can throw a `DimensionMismatch` if the relative times differ between windows.
    Exclude events too close to either end of the recording for a full window.
    The limits of ±0.505 s fall halfway between samples, so rounding cannot exclude the samples at ±0.5 s.

## Averages of sample pairs

[`coarsegrain`](@ref) groups adjacent samples in pairs along a new last dimension.
For a vector, the mean over the second dimension gives the average of each pair.

```@example utils
C = coarsegrain(x; dims = 𝑡)
h = dropdims(mean(C; dims = 2); dims = 2)     # the mean of each pair
h = regularize(h)                             # the times as a range again
size(C), samplingrate(h)
```

The 1,000 samples form 500 pairs, so the new sampling rate is 50 Hz.
Specify `dims = 𝑡` to pair samples only in time.
By default, `coarsegrain` pairs neighbors along every dimension and averages their labels, which fails for variable names such as `:left` and `:right`.

## Derivatives

[`centralderiv`](@ref) estimates the slope at each interior point from the samples on either side.

```@example utils
dx = centralderiv(x)
dx[1:3]
```

The first two estimates agree since `centralderiv` repeats the nearest interior estimate at each end of the series.

A difference gives the change per sample.
The corresponding derivative divides this change by the sampling period.

| Samples | Derivative | Difference |
|:---|:---|:---|
| Previous and next | [`centralderiv`](@ref) | [`centraldiff`](@ref) |
| Previous and current | [`leftderiv`](@ref) | [`leftdiff`](@ref) |
| Current and next | [`rightderiv`](@ref) | [`rightdiff`](@ref) |

The `grad` keyword accepts a function of two values in place of subtraction.
For angles in radians, use `grad = phasegrad` to wrap each difference into ``[-\pi,\pi)``.

`centralderiv` and `centraldiff` accept ranges and integer data.
For one-sided differences and derivatives, use a floating-point array, e.g., `leftderiv(float.(x))`.

The forms ending in `!` overwrite the input.
For a time axis with units or [dates](dates.md), use the derivative without `!`.
The change in units makes the in-place method throw an `ArgumentError`.
A derivative requires a sampling period of fixed length, which excludes months, quarters, and years.

## Joining series

[`stitch`](@ref) joins regular series end to end.
The sampling periods must agree, as must the variable labels for multivariate series.
The new time axis starts one sampling period after zero, except for [calendar dates](dates.md#Dates-and-durations).

To merge two univariate series in time order and keep their original sample times, use [`interlace`](@ref).

## Delay embedding

A delay embedding represents the state of a system by a sequence of samples a fixed time apart.
Here [`delayembed`](@ref) puts three samples in each row of a matrix, with a delay of ten sampling periods between them.

```@example utils
E = delayembed(x, 3, 10)         # 3 samples, 10 sampling periods apart
dims(E)
```

Each row is labeled with the time of its last sample.
The columns give the values at −0.2, −0.1, and 0 s relative to that time.

## Angles and phases

The arithmetic mean of 0.01 and `2π - 0.01` radians is π, although the midpoint of the shorter arc between the two angles is zero.
[`resultant`](@ref) represents each angle as a complex unit vector and returns the mean of these vectors.
The angle of the mean vector gives the [`circularmean`](@ref).
Its length, [`resultantlength`](@ref), is close to one for nearly equal angles and close to zero for angles spread uniformly around the circle.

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
