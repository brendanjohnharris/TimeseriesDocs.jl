```@meta
CurrentModule = TimeseriesBase
```

# Dates

Use a `Date` or `DateTime` axis to group observations by calendar period.
For spectral analysis or interpolation, convert the dates to [elapsed time](#Spectra-and-interpolation).

## A series with dates

The following series contains a daily oscillation sampled every six hours throughout 2024.

```@example dates
using TimeseriesTools, Dates, Statistics
t = DateTime(2024, 1, 1):Hour(6):DateTime(2024, 12, 31, 18)
n = length(t)
cycle = sin.(2π .* (1:n) ./ 4)                # 4 samples per day
x = Timeseries(cycle .+ 0.1 .* randn(n), t)
x isa DateTimeseries, x isa RegularTimeseries
```

A range of dates or [durations](#Dates-and-durations) gives a series that is both a
[`DateTimeseries`](@ref) and a [`RegularTimeseries`](@ref).

## Averages by month or year

`DimensionalData.groupby` groups samples by a function of their time points, here the month.

```@example dates
monthly = mean.(groupby(x, 𝑡 => month))
```

For a recording spanning several years, `month` groups all Januaries together.
Use `yearmonth` to keep the months of different years separate or `year` for annual means.

## Sampling period and rate

[`samplingperiod`](@ref) and [`duration`](@ref) return `Period`s, which you can divide by
`Day(1)` to express the result in days. [`samplingrate`](@ref) gives the rate per second.

```@example dates
samplingperiod(x), duration(x) / Day(1), samplingrate(x)
```

A `Month`, `Quarter`, or `Year` has no fixed duration, so `samplingrate` and [`nyquist`](@ref)
throw an `ArgumentError` for these sampling periods.

## Windows

[`buffer`](@ref) labels each window with the mean of the sample times. The four samples
at midnight, 06:00, noon, and 18:00 therefore give a daily window centered at 09:00.

```@example dates
daily = buffer(x, 4)      # 4 samples of 6 h: one window per day
collect(times(daily)[1:3])
```

[`window`](@ref) and [`coarsegrain`](@ref) also use the mean time, rounded to the nearest
day for `Date` values. [`delayembed`](@ref) uses the time of the last sample in each row.

Use [calendar groups](#Averages-by-month-or-year) for monthly, quarterly, or yearly data,
since `buffer`, `window`, and `delayembed` require a fixed sampling period.

## Slightly irregular times

Suppose the recorded times differ from the sampling grid by up to 200 ms.

```@example dates
jitter = Millisecond.(rand(-200:200, n))
z = Timeseries(parent(x), collect(t) .+ jitter)   # off by up to 0.2 s
z isa RegularTimeseries
```

[`regularize`](@ref) fits a grid by least squares, so the first fitted time can
differ from midnight. The default tolerance is zero for dates. Set `atol` to the
largest deviation you will accept from the fitted grid.

```@example dates
r = regularize(z; atol = Second(1))
r isa RegularTimeseries
```

```@example dates
collect(times(r)[1:2])     # 6 hours apart
```

`rectify`, `rectifytime`, and `matchdim` reject dates. Use `regularize` in their place.

## Spectra and interpolation

For [`powerspectrum`](../analysis/spectra.md), wavelet transforms, or interpolation,
replace the dates with a numeric range using [`relabel`](arrays.md#New-labels).
With elapsed time in days, the spectral peak is at one cycle per day.

```@example dates
days = range(0; step = samplingperiod(x) / Day(1), length = n)
h = relabel(x, 𝑡 => days)
S = powerspectrum(h, 1 / 28)      # averaged over 28-day windows
freqs(S)[argmax(S)]               # one cycle per day
```

## Dates and durations

[`stitch`](@ref) continues a calendar axis from the first date of the first series.
With durations such as `Hour(6)`, the joined series starts one sampling period after zero.
Use `regularize(x; zero = true)` to convert a calendar axis to durations starting at zero.

[Text files](io.md#Text-files) store dates in ISO 8601 format and durations as counts,
with the type in the header. Use a single `Period` type throughout a duration axis.
Both `regularize` and `savetimeseries` for `.tsv` throw an `ArgumentError` for mixed
period types or `Dates.Time` values.

## Reference

```@docs
DateTimeseries
DateIndex
DateTimeIndex
```
