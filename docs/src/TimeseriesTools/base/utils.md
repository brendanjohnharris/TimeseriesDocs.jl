```@meta
CurrentModule = TimeseriesBase
```

# Sampling, windows, and derivatives

How long is a recording of 1,000 samples taken 100 times a second?
Let's look at the time axis of a sine wave sampled at this rate.

## Sampling rate and duration

```@example utils
using TimeseriesTools
t = 0.0:0.01:9.99
x = Timeseries(sin.(t), t)
samplingrate(x), samplingperiod(x), nyquist(x), duration(x)
```

The sampling period is 0.01 seconds and the Nyquist frequency is half the sampling rate, or 50 Hz.
Why is [`duration`](@ref) only 9.99 seconds? It measures the time from the first sample to the last, so there are only 999 intervals.

## Nearly regular times

Small errors in the recorded times can keep you from using a function that requires [regular sampling](timeseries.md#Regular-sampling).
[`regularize`](@ref) fits a range to the times by least squares and uses it as the new time axis.

```@example utils
t = collect(0.0:0.1:9.9) .+ 1e-9 .* randn(100)   # small errors
j = Timeseries(randn(100), t)
j isa RegularTimeseries, regularize(j) isa RegularTimeseries
```

By default, `regularize` throws an error if any time differs from the grid by more than a millionth of the fitted sampling period.
For [dates](dates.md#Slightly-irregular-times) the default tolerance is zero.
If you know the precision of your times, you can set the tolerance yourself, e.g. `atol = 1e-3` for times in seconds rounded to milliseconds.

With several recordings, `regularize(recordings)` crops them to their common interval and fits a shared grid.
Use `regularize.(recordings)` if you want a separate grid for each one.

## Windows

To divide our sine wave into one-second windows, we can use [`buffer`](@ref) with 100 samples per window.

```@example utils
b = buffer(x, 100)               # windows of 100 samples
length(b), size(b[1]), times(b)[1:3]
```

This gives us ten shorter series, each labeled with the time at its center.
Now let's slide the window along by half a second at a time.

```@example utils
w = window(x, 100, 50)           # windows of 100 samples, sliding by 50
length(w)
```

The third argument to [`window`](@ref) is the step in samples. For `buffer` it's the overlap.
Both functions keep the other dimensions, such as channels, and drop any incomplete windows at the end unless you pass `discard = false`.

## Windows around events

Suppose we recorded three events and want to see what the signal looks like, on average, half a second before and after an event.
We can take a window around each event with [`align`](@ref) and average the windows.

```@example utils
using Statistics
events = times(x[𝑡 = Near([2.003, 5.007, 8.0])])  # the nearest samples
trials = align(x, events, (-0.505, 0.505))        # 0.5 s on either side
average = mean(trials)
length(trials), extrema(times(average))
```

The events are now at time zero in their respective windows. You can keep the original times with `zero = false`.

!!! info
    For `mean` to work, the windows need matching relative times.
    Move each event to the nearest sample with `Near` and leave out events too close to either end for a full window.
    We also placed the limits halfway between samples, at ±0.505 seconds.
    This way a rounding error won't exclude a sample at ±0.5 seconds.

## Averages of sample pairs

To halve the sampling rate by averaging each pair of consecutive samples, use [`coarsegrain`](@ref).
It puts the two members of each pair along a new last dimension, so for a vector we take the mean over the second dimension.

```@example utils
C = coarsegrain(x; dims = 𝑡)
h = dropdims(mean(C; dims = 2); dims = 2)     # the mean of each pair
h = regularize(h)                             # the times as a range again
size(C), samplingrate(h)
```

It's important to specify `dims = 𝑡` if you have several variables.
By default, `coarsegrain` pairs neighboring entries along every dimension and tries to average their labels.
This fails for channel names such as `:left` and `:right`.

## Derivatives

[`centralderiv`](@ref) estimates the slope at each interior point from the two neighboring samples.
Look at the first two values.

```@example utils
dx = centralderiv(x)
dx[1:3]
```

The first sample has no predecessor, so it gets the same derivative as the second sample.
The last sample repeats its neighbor too.

A difference gives the change per sample. A derivative divides this by the sampling period.

| Samples | Derivative | Difference |
|:---|:---|:---|
| Previous and next | [`centralderiv`](@ref) | [`centraldiff`](@ref) |
| Previous and current | [`leftderiv`](@ref) | [`leftdiff`](@ref) |
| Current and next | [`rightderiv`](@ref) | [`rightdiff`](@ref) |

`centraldiff` and `centralderiv` accept integers and ranges. For one-sided differences and derivatives use floating-point values, e.g. `leftderiv(float.(x))`.
For angles in radians, pass `grad = phasegrad` so that a small step across a full turn gives a small difference.

The functions ending in `!` overwrite the input.
With units or [dates](dates.md) on the time axis, in-place derivatives throw an `ArgumentError` because the result has different units.
The sampling period must have a fixed length.

## Joining series

To put two recordings with the same sampling period end to end, use [`stitch`](@ref).
To keep the original times and sort the samples of two univariate series by time, use [`interlace`](@ref).

## Delay embedding

You can describe each point in a signal by its current value and a few earlier values.
For example, [`delayembed`](@ref) can put three samples, each ten sampling periods apart, into each row of a matrix.

```@example utils
E = delayembed(x, 3, 10)         # 3 samples, 10 sampling periods apart
dims(E)
```

The row label is the time of the last sample in the row.
The column labels give the times relative to that sample, here `-0.2`, `-0.1`, and `0` seconds.

## Angles and phases

Halfway between 0.01 and `2π - 0.01` radians on a circle is 0, although the arithmetic mean is π.
[`circularmean`](@ref) treats angles in radians as unit vectors and takes the angle of their mean.
[`resultantlength`](@ref) measures the length of that mean, close to 1 when the angles agree and close to 0 when they're evenly spread around the circle.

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
