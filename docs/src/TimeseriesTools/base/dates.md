```@meta
CurrentModule = TimeseriesBase
```

# Dates

A `Date` or `DateTime` axis labels each sample by its calendar date.
Use these labels to group measurements by month or year.

## A series with dates

The signal below has a daily oscillation with added noise.
We sample the signal every six hours throughout 2024, starting at midnight on January 1.

```@example dates
using TimeseriesTools, Dates, Statistics, Random
Random.seed!(0)
t = DateTime(2024, 1, 1):Hour(6):DateTime(2024, 12, 31, 18)
n = length(t)
cycle = sin.(2π .* (1:n) ./ 4)                # 4 samples per day
x = Timeseries(cycle .+ 0.1 .* randn(n), t)
x isa DateTimeseries, x isa RegularTimeseries
```

The dates form a range, so `x` is both a [`DateTimeseries`](@ref) and a [`RegularTimeseries`](@ref).

## Averages by month or year

`groupby` from DimensionalData groups samples by a function of the sample time.
To compute monthly means, group by `month` and take the mean of each group.

```@example dates
monthly = mean.(groupby(x, 𝑡 => month))
```

If the series spans several years, `month` groups all Januaries together.
Use `yearmonth` to keep the years separate, or `year` for annual means.

## Sampling period and rate

[`samplingperiod`](@ref) and [`duration`](@ref) return `Period` values.
Divide a duration by `Day(1)` to express the result in days.

```@example dates
samplingperiod(x), duration(x) / Day(1), samplingrate(x)
```

The first and last samples are 365.75 days apart, since the recording ends at 18:00 on December 31.
[`samplingrate`](@ref) gives the rate per second, here one sample every 21,600 s.
[`nyquist`](@ref) gives half that rate in the same units.

A `Month`, `Quarter`, or `Year` has no fixed number of seconds.
Both functions throw an `ArgumentError` for these sampling periods.

## Windows

Since the series starts at midnight and has four samples per day, [`buffer`](@ref) with a window of four samples gives one window per calendar day.

```@example dates
daily = buffer(x, 4)      # 4 samples of 6 h: one window per day
collect(times(daily)[1:3])
```

Each window is labeled 09:00, the mean of the sample times at midnight, 06:00, noon, and 18:00.
[`window`](@ref) and [`coarsegrain`](@ref) also use the mean time, rounded to whole days for `Date` values.
[`delayembed`](@ref) labels each row with the time of its last sample.

Use [calendar groups](#Averages-by-month-or-year) for monthly, quarterly, or yearly data.
With these sampling periods, `buffer`, `window`, and `delayembed` can throw a `MethodError`.

## Slightly irregular times

Here we shift each sample time by a random amount of up to 200 ms, leaving the measurements unchanged.

```@example dates
jitter = Millisecond.(rand(-200:200, n))
z = Timeseries(parent(x), collect(t) .+ jitter)   # off by up to 0.2 s
z isa RegularTimeseries
```

The perturbed times no longer form a range.
[`regularize`](@ref) fits a regular grid by least squares and checks the distance of each time from the grid.
For dates the default tolerance is zero.
To allow deviations of up to one second, set `atol = Second(1)`.

```@example dates
r = regularize(z; atol = Second(1))
r isa RegularTimeseries
```

The fit uses all the sample times, so the first time can fall a few milliseconds before or after midnight.

```@example dates
collect(times(r)[1:2])     # 6 hours apart
```

The fitted times are again six hours apart.
Use `regularize` for dates, since `rectify`, `rectifytime`, and `matchdim` reject date axes.

## Spectra and interpolation

For spectral analysis or interpolation, replace the dates with elapsed time on a numeric axis.
Here [`relabel`](arrays.md#New-labels) gives the time in days since the first sample.

```@example dates
days = range(0; step = samplingperiod(x) / Day(1), length = n)
h = relabel(x, 𝑡 => days)
S = powerspectrum(h, 1 / 28)      # averaged over 28-day windows
freqs(S)[argmax(S)]               # one cycle per day
```

The [power spectrum](../analysis/spectra.md) peaks at one cycle per day, the frequency of the original oscillation.
Use the same conversion before computing a wavelet transform.

## Dates and durations

A [`DateTimeseries`](@ref) can also have durations, such as `Hour(6)`, on the time axis.
For example, `regularize(x; zero = true)` converts the dates to elapsed times starting at zero.

When joining series with [`stitch`](@ref), a calendar axis starts on the first date of the first series.
With numbers or durations, the joined series starts one sampling period after zero.

[Text files](io.md#Text-files) store dates in ISO 8601 format and durations as counts.
`loadtimeseries` restores the type recorded in the header.

!!! note
    `Dates.Time` represents a time of day and wraps at midnight.
    Use `DateTime` for instants and a single `Period` type for durations.
    Both `regularize` and `savetimeseries` for `.tsv` throw an `ArgumentError` for `Dates.Time` or mixed period types.

## Reference

```@docs
DateTimeseries
DateIndex
DateTimeIndex
```
