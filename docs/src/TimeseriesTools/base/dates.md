```@meta
CurrentModule = TimeseriesBase
```

# Dates

Time lookups can be `Date`/`DateTime` values (instants) or `Period`s (durations) rather than
numbers, in which case the series is a [`DateTimeseries`](@ref). A lookup built from a
`Dates` range is regular, so the series is also a [`RegularTimeseries`](@ref).

```@example dates
using TimeseriesTools, Dates, Statistics
t = DateTime(2024, 1, 1):Hour(6):DateTime(2024, 12, 31)
y = Timeseries(sin.(2π .* (1:length(t)) ./ 4) .+ 0.1 .* randn(length(t)), t)
y isa DateTimeseries, y isa RegularTimeseries
```

## Sampling metadata

[`samplingperiod`](@ref) and [`duration`](@ref) return `Period`s. A rate needs a fixed
duration to divide into, so [`samplingrate`](@ref) and [`nyquist`](@ref) return a `Unitful`
quantity (a `Hour(6)` step gives `1/21600 s^-1`), and throw for a calendar period (`Year`,
`Month`, `Quarter`), which has no fixed length.

```@example dates
samplingperiod(y), Day(duration(y)), samplingrate(y)
```

## Windowing and grid repair

[`buffer`](@ref), [`window`](@ref), and [`coarsegrain`](@ref) label each window with the mean of
its own time values, rounded to a whole day on an axis of `Date`s. [`delayembed`](@ref) labels each row with the time of its last sample.

```@example dates
daily = buffer(y, 4)      # 4 samples of 6 h: one buffer per day
times(daily)[1:3]
```

On an axis of `Date`s or `DateTime`s, these functions need a step of fixed length, and `buffer`,
`window`, and `delayembed` throw a `MethodError` on monthly, quarterly, or yearly data. Group such a
series by calendar period instead: `mean.(groupby(y, 𝑡 => year))` gives the yearly means.

[`regularize`](@ref) repairs a nominally regular lookup that has drifted. On a `Dates`
lookup the fit runs on exact integer offsets, `atol` may be given as a `Period`, and the
default tolerance is exact, since a `Dates` lookup carries no float jitter. (The older
`rectify`, `rectifytime` and `matchdim` reject a `Dates` lookup and point here.)

```@example dates
jitter = Millisecond.(rand(-200:200, length(t)))
z = Timeseries(parent(y), collect(t) .+ jitter)   # irregular: every stamp is off by up to 0.2 s
z isa RegularTimeseries
```

```@example dates
r = regularize(z; atol = Second(1))
r isa RegularTimeseries, times(r)[1:2]
```

The grid is fitted by least squares over all the stamps, so it need not pass through the
first one: here it can start a few milliseconds before or after midnight.

## Spectra and interpolation

Spectra, wavelet transforms, and interpolation throw a `MethodError` on an axis of dates. Replace the
dates by the time since the first sample, here in days:

```@example dates
h = relabel(y, 𝑡 => range(0; step = samplingperiod(y) / Day(1), length = length(y)))
S = powerspectrum(h, 1 / 28)      # averaged over 28-day windows
freqs(S)[argmax(S)]               # one cycle per day
```

## Calendar operations

Because the lookup is a calendar, DimensionalData's grouping works directly: here the
monthly mean.

```@example dates
monthly = mean.(groupby(y, 𝑡 => month))
```

[`stitch`](@ref) preserves an instant axis, continuing the calendar from the first series'
own start; a numeric or `Period` index restarts one step from the origin instead.
`regularize(...; zero = true)` deliberately returns a `Period` axis, since elapsed time is a
duration rather than an instant.

Saving to `.tsv` writes instants as ISO 8601 and periods as bare counts, recording the type in
the header so that [`loadtimeseries`](@ref) restores it; see [IO](io.md).

`Dates.Time` (a time of day) and lookups mixing several `Period` types are not supported. A series can
be built from either, but [`regularize`](@ref) and saving to `.tsv` throw an `ArgumentError`.

## Reference

```@docs
DateTimeseries
DateIndex
DateTimeIndex
```
