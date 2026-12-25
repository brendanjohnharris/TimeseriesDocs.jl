```@meta
CurrentModule = TimeseriesBase
```

# Utilities

Helpers for sampling metadata, windowing, embedding, regularisation, derivatives, and
circular statistics. All operate on the core types from
[Time series](timeseries.md).

## Sampling metadata

```@example utils
using TimeseriesTools
x = Timeseries(sin.(0.0:0.01:9.99), 0.0:0.01:9.99)
samplingrate(x), samplingperiod(x), nyquist(x), duration(x)
```

```@docs
times
step(::RegularTimeseries)
samplingrate
samplingperiod
nyquist
duration
Interval(::AbstractTimeseries)
```

## Windowing and reshaping

[`buffer`](@ref) cuts a regular series into consecutive windows, and [`window`](@ref) into sliding ones.
Both accept a vector or a matrix, and return a vector of sub-series, indexed by the time at the center of each window. A final window
shorter than the rest is dropped, unless you pass `discard = false`.

```@example utils
b = buffer(x, 100)               # 100-sample non-overlapping windows
length(b), size(b[1]), times(b)[1:3]
```

```@example utils
w = window(x, 100, 50)           # 100-sample windows sliding by 50
length(w)
```

[`delayembed`](@ref) builds a delay-coordinate embedding: a matrix whose rows are the embedded
vectors. Each row is labeled with the time of its last sample, and each column with its delay:

```@example utils
E = delayembed(x, 3, 10)         # 3 samples, 10 sampling periods apart
dims(E)
```

[`coarsegrain`](@ref) stacks neighboring samples in pairs along a new last dimension. By default it
does so along every dimension, which also pairs channels, and throws an error if their labels are not
numbers. Pass `dims = 𝑡` to pair in time only:

```@example utils
using Statistics
C = coarsegrain(x; dims = 𝑡)
h = regularize(dropdims(mean(C; dims = 2); dims = 2))    # the mean of each pair
size(C), samplingrate(h)
```

[`stitch`](@ref) joins regular series end to end on a continuous time axis (the sampling periods
must match). A numeric time axis restarts one step from the origin, while a `DateTime` axis continues
the calendar of the first series.

```@docs
stitch
coarsegrain
buffer
window
delayembed
interlace
Dropdims
```

## Windows around events

[`align`](@ref) cuts a window around each of a set of event times. The times in each window are
relative to its event, unless you pass `zero = false`. The mean over the windows is an event-triggered
average:

```@example utils
events = times(x[𝑡 = Near([2.003, 5.007, 8.0])])    # the samples nearest to the events
trials = align(x, events, (-0.505, 0.505))          # 0.5 s either side, plus half a sample
average = mean(trials)
length(trials), extrema(times(average))
```

`mean` throws a `DimensionMismatch` unless all windows have the same relative times. So move each event
to the nearest sample, as above, and end the window half a sample past the last one you want: rounding
decides whether a sample on the edge is included. Leave out events too close to either end of the
series for a full window.

```@docs
align
```

## Regularising time axes

[`regularize`](@ref) repairs float jitter in a nominally regular lookup, fitting the grid by
least squares and throwing if any point deviates by more than `atol`. The default `atol` is a
millionth of the step (zero for dates), so rounded times need a larger one, such as `atol = 1e-3` for times in seconds
rounded to 1 ms. Given several arrays, `regularize` crops them to their common range and puts them on
one shared grid. It supersedes
[`rectify`](@ref), [`rectifytime`](@ref), and [`matchdim`](@ref), which remain for existing
code.

```@example utils
t = collect(0.0:0.1:9.9) .+ 1e-9 .* randn(100)   # jittered stamps
j = Timeseries(randn(100), t)
j isa RegularTimeseries, regularize(j) isa RegularTimeseries
```

```@docs
regularize
rectify
rectifytime
matchdim
```

## Derivatives

Three finite-difference flavours: left, right, and centred. The `diff` forms difference
neighbouring samples; the `deriv` forms divide by the sampling period. Each has an in-place
(`!`) and an allocating form, and a `grad` keyword to swap in another difference operator
(see [`phasegrad`](@ref) for angles).

When the time axis has units or holds dates, a derivative has different units from the series, so it
cannot be written into the same array: the in-place `deriv` forms throw an `ArgumentError`. Use the
allocating forms there. (Steps of months or years have no fixed length, and allow no derivative.) The result is stored in a copy of the series, with the same number type, so
convert integers and ranges first, as in `centralderiv(float.(x))`.

```@example utils
dx = centralderiv(x)
dx[1:3]
```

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

## Circular statistics

For phase series and other angular data.

```@docs
resultant
resultantlength
circularmean
circularvar
circularstd
phasegrad
```

## Metadata helpers

```@docs
addrefdim
addmetadata
```

## Spike-train helpers

[`spiketrain`](@ref) and [`spiketimes`](@ref) are documented with the
[spike-train](../analysis/spiketrains.md) tools.
