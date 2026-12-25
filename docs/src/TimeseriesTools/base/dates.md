```@meta
CurrentModule = TimeseriesBase
```

# Dates

The times of a series can be `Date` or `DateTime` values instead of numbers. You can then average the
series by month or by year, while spectra and interpolation need the dates converted to numbers first.

## A series with dates

Give a range of dates as the times. The series below has a sample every 6 hours for one year, and repeats
every day:

```@example dates
using TimeseriesTools, Dates, Statistics
t = DateTime(2024, 1, 1):Hour(6):DateTime(2024, 12, 31, 18)
n = length(t)
cycle = sin.(2π .* (1:n) ./ 4)                # 4 samples per day
x = Timeseries(cycle .+ 0.1 .* randn(n), t)
x isa DateTimeseries, x isa RegularTimeseries
```

- The times can also be durations, such as `Hour(6)` (see [Dates and durations](#Dates-and-durations)).
- With dates or durations as times, a series is a [`DateTimeseries`](@ref). If the times are a range, the series
  is also a [`RegularTimeseries`](@ref).

## Averages by month or year

`groupby`, from `DimensionalData`, collects the samples that belong to the same month or year. Here, the
mean for each month:

```@example dates
monthly = mean.(groupby(x, 𝑡 => month))
```

`mean.(groupby(x, 𝑡 => year))` gives the yearly means. In a series of several years, `month` collects all
Januaries in one group, while `yearmonth` keeps the years apart.

## Sampling period and rate

[`samplingperiod`](@ref) and [`duration`](@ref) return a `Period`, such as `Hour(6)`. Divide a duration by
`Day(1)` to get the number of days. [`samplingrate`](@ref) returns a rate per second, with a unit from
`Unitful`:

```@example dates
samplingperiod(x), duration(x) / Day(1), samplingrate(x)
```

- One sample every 6 hours is a sampling rate of `1/21600 s^-1`.
- [`nyquist`](@ref) returns the Nyquist frequency, half the sampling rate, in the same unit.
- Years, quarters, and months have no fixed length. If the sampling period is a `Year`, `Quarter`, or
  `Month`, `samplingrate` and `nyquist` throw an error.

## Windows

[`buffer`](@ref) cuts a series into windows with the same number of samples. The label of each window is the
mean of its times:

```@example dates
daily = buffer(x, 4)      # 4 samples of 6 h: one window per day
collect(times(daily)[1:3])
```

The first window holds the samples at 0:00, 6:00, 12:00, and 18:00, so its label is 9:00.

- [`window`](@ref) and [`coarsegrain`](@ref) label their windows in the same way. If the times are `Date`
  values, the labels are rounded to a whole day.
- [`delayembed`](@ref) labels each row with the time of its last sample.
- With dates, these functions need a sampling period of fixed length. On monthly, quarterly, or yearly data,
  `buffer`, `window`, and `delayembed` throw a `MethodError`. Group such a series
  [by calendar period](#Averages-by-month-or-year) instead.

## Slightly irregular times

If the recorded times are a little off, the series is not regular:

```@example dates
jitter = Millisecond.(rand(-200:200, n))
z = Timeseries(parent(x), collect(t) .+ jitter)   # off by up to 0.2 s
z isa RegularTimeseries
```

[`regularize`](@ref) replaces such times by a regular grid. The keyword `atol` sets the largest deviation to
accept, here one second:

```@example dates
r = regularize(z; atol = Second(1))
r isa RegularTimeseries
```

```@example dates
collect(times(r)[1:2])     # 6 hours apart
```

- The grid is fitted to all times by least squares, so it need not pass through the first one. Here, the grid
  can start a few milliseconds before or after midnight.
- Dates are whole numbers of milliseconds or days, without rounding errors. The default of `atol` is
  therefore zero for dates, which accepts no deviation at all.
- The older functions `rectify`, `rectifytime`, and `matchdim` do not accept dates. The error message points
  to `regularize`.

## Spectra and interpolation

Spectra, wavelet transforms, and interpolation throw a `MethodError` on an axis of dates. With
[`relabel`](@ref) (new in version 0.3.1 of `TimeseriesBase`), replace the dates by the time since the first
sample, here in days:

```@example dates
days = range(0; step = samplingperiod(x) / Day(1), length = n)
h = relabel(x, 𝑡 => days)
S = powerspectrum(h, 1 / 28)      # averaged over 28-day windows
freqs(S)[argmax(S)]               # one cycle per day
```

## Dates and durations

A date is a point in the calendar, while a duration, stored as a `Period` such as `Hour(6)`, is the time that
has passed since some start. A few functions treat the two differently:

- [`stitch`](@ref) joins series end to end. With dates, the result continues the calendar from the start of the
  first series. With numbers or durations, the new times start one sampling period after zero.
- [`regularize`](@ref) with `zero = true` lets the times start at zero, so the result has durations even if
  the input has dates.
- Saving to a `.tsv` file writes dates in the ISO 8601 format and durations as plain numbers. The header of
  the file holds the type, so [`loadtimeseries`](@ref) returns the original dates or durations (see
  [Saving and loading](io.md)).

`Dates.Time` (a time of day) and times that mix several `Period` types are not supported. You can make a
series from either, but [`regularize`](@ref) and saving to `.tsv` throw an `ArgumentError`.

## Reference

```@docs
DateTimeseries
DateIndex
DateTimeIndex
```
