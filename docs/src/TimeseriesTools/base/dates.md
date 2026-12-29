```@meta
CurrentModule = TimeseriesBase
```

# Dates

If you know when each measurement was taken, you can use `Date` or `DateTime` values as the times of a series.
This lets you select or group samples by calendar date.

## A series with dates

Suppose we take a measurement every six hours throughout 2024.
We'll use a signal that repeats once a day, with some noise added.

```@example dates
using TimeseriesTools, Dates, Statistics
t = DateTime(2024, 1, 1):Hour(6):DateTime(2024, 12, 31, 18)
n = length(t)
cycle = sin.(2π .* (1:n) ./ 4)                # 4 samples per day
x = Timeseries(cycle .+ 0.1 .* randn(n), t)
x isa DateTimeseries, x isa RegularTimeseries
```

This series is both a [`DateTimeseries`](@ref) and a [`RegularTimeseries`](@ref), since the dates form a range.

## Averages by month or year

To get one average per month, use `groupby` from DimensionalData and take the mean of each group.

```@example dates
monthly = mean.(groupby(x, 𝑡 => month))
```

If your recording spans several years, `month` puts all Januaries in the same group.
Use `yearmonth` to keep them separate, or `year` for one mean per year.

## Sampling period and rate

[`samplingperiod`](@ref) gives us a `Period`, here `Hour(6)`.
You can divide the [`duration`](@ref) by `Day(1)` to express it in days.

```@example dates
samplingperiod(x), duration(x) / Day(1), samplingrate(x)
```

Notice that [`samplingrate`](@ref) is in samples per second.
A month, quarter, or year has no fixed number of seconds, so `samplingrate` and [`nyquist`](@ref) throw an error for those sampling periods.

## Windows

How would you group the samples into days? Since we started at midnight and have four samples per day, we can use [`buffer`](@ref) with a window size of four.

```@example dates
daily = buffer(x, 4)      # 4 samples of 6 h: one window per day
collect(times(daily)[1:3])
```

Why do the labels all say 09:00? The four sample times (midnight, 06:00, noon, and 18:00) average to 09:00.
[`window`](@ref) and [`coarsegrain`](@ref) use the same convention, rounding to whole days for `Date` values.
[`delayembed`](@ref) uses the last sample time in each row instead.

With a `Month`, `Quarter`, or `Year` step between dates, `buffer`, `window`, and `delayembed` fail.
Use [calendar groups](#Averages-by-month-or-year) instead.

## Slightly irregular times

Let's move each sample by up to 200 milliseconds.

```@example dates
jitter = Millisecond.(rand(-200:200, n))
z = Timeseries(parent(x), collect(t) .+ jitter)   # off by up to 0.2 s
z isa RegularTimeseries
```

We can fit a regular grid to these times with [`regularize`](@ref).
For dates, the default tolerance is zero. Here we'll allow a difference of up to a second between each recorded time and its position on the grid.

```@example dates
r = regularize(z; atol = Second(1))
r isa RegularTimeseries
```

The grid fits all the times by least squares. In particular, the first time can now be a little before or after midnight.

```@example dates
collect(times(r)[1:2])     # 6 hours apart
```

The older `rectify`, `rectifytime`, and `matchdim` functions don't accept dates.

## Spectra and interpolation

For a power spectrum, wavelet transform, or interpolation, first convert the dates to numbers.
Let's use [`relabel`](@ref) to express time in days since the start of the recording.

```@example dates
days = range(0; step = samplingperiod(x) / Day(1), length = n)
h = relabel(x, 𝑡 => days)
S = powerspectrum(h, 1 / 28)      # averaged over 28-day windows
freqs(S)[argmax(S)]               # one cycle per day
```

Our frequencies are now in cycles per day, so the peak at 1 corresponds to the daily cycle.

## Dates and durations

You can also use durations such as `Hour(6)` as the labels of a `DateTimeseries`.
For example, `regularize(x; zero = true)` gives you elapsed times starting at zero.

The distinction matters when you join recordings with [`stitch`](@ref).
With dates, the joined series starts on the first date of the first recording.
With durations or numbers, it starts one sampling period after zero.

[Text files](io.md#Text-files) store dates in ISO 8601 format and durations as counts. The header records the type so that `loadtimeseries` can restore it.

!!! note
    `Dates.Time` wraps around at midnight. Use `DateTime` for instants and a single `Period` type for durations.
    Both `regularize` and saving to `.tsv` reject `Dates.Time` and mixtures of different `Period` types.

## Reference

```@docs
DateTimeseries
DateIndex
DateTimeIndex
```
