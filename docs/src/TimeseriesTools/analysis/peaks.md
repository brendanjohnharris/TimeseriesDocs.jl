```@meta
CurrentModule = TimeseriesTools
```

# Peaks and spectral fitting

To find the frequency of a rhythm, you can look for a local maximum in the power spectrum.
If the peak is broad, you might also want to know its width. We'll estimate both by fitting a curve to the spectrum.

## Finding peaks

We'll vary the frequency of a 10 Hz tone by half a hertz in either direction and add some [colored noise](spectra.md#Log-frequency-sampling).

```@example mapple
using TimeseriesTools, Random
Random.seed!(2)
t = 0:0.001:300                                 # 300 s at 1 kHz
ϕ = 2π .* (10 .* t .+ (0.5 / (2π * 0.05)) .* (1 .- cos.(2π * 0.05 .* t)))
rhythm = sin.(ϕ)                                # 10 Hz, varies by ±0.5 Hz
x = colorednoise(t; α = 1.5) .+ 0.5 .* rhythm   # on a 1/f^1.5 background
S = powerspectrum(x, 0.05)
nothing # hide
```

We'd like to find the most prominent peak.
To determine the *prominence*, follow the spectrum on either side of a peak until you reach a higher peak or the edge of the spectrum.
Find the lowest value on each side. The prominence is the height of the peak above the higher of these two values.

With the following arguments, [`findpeaks`](@ref) compares each candidate with the 20 samples on either side of it and keeps the one with the greatest prominence.

```@example mapple
pks, proms, widths = findpeaks(S, 20; N = 1)
lookup(pks, 𝑓), widths
```

The maximum is at 9.6 Hz. `widths` gives us the interval at half prominence.
To label the samples that fall in each interval, pass the same arguments to [`maskpeaks`](@ref).

Both functions work on time series as well. For multivariate data, use `dims` to choose the axis to search (the first by default).
Gaps can hide peaks. Use `strict = false` to skip `NaN` and `missing` values.

## Fitting a spectrum with MAPPLE

Let's see if we can recover the center frequency of 10 Hz.
[`MAPPLE`](@ref) fits Gaussian peaks on top of a background made up of one or more power laws.
On logarithmic axes each power law is a straight line, with a smooth transition between successive lines.
The slope of each line is the exponent `β`. For our `1/f^1.5` background we expect a slope of -1.5.

### Preparing the spectrum

Select positive frequencies and [average the spectrum in logarithmic bins](spectra.md#Log-frequency-sampling).
This way the many samples at high frequencies won't dominate the fit.
If your spectrum has units, strip them with `ustripall(S)` first.
The frequencies will be in hertz if you measured time in seconds.

```@example mapple
Slog = logsample(S[𝑓 = 1 .. 200])
length(S), length(Slog)
```

### Running the fit

Load `Optim` and `ForwardDiff` to refine the fits.
By default `fit` tries one, two, and three power laws and picks the model with the lowest Bayesian information criterion (BIC).
For each model it looks for peaks after subtracting the estimated background in log space.

```@example mapple
using Optim, ForwardDiff
m = fit(MAPPLE, Slog)
```

Without the two packages you'll only get a rough fit with the same initial slope for every component.

### Quality of the fit

Let's draw the fitted curve over the spectrum with [`predict`](@ref).
Both [`rsquared`](@ref) and [`mapple_residuals`](@ref) compare the data with the model in log-10 power, the quantity used in the least-squares fit.

```@example mapple
using CairoMakie, TimeseriesMakie
f = collect(lookup(Slog, 𝑓))
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Power",
          title = "R² = $(round(rsquared(m, Slog); digits = 5))")
scatter!(ax, f, collect(parent(Slog)); label = "spectrum")
lines!(ax, f, predict(m, f); color = :crimson, linewidth = 2,
       label = "MAPPLE")
axislegend(ax)
fig
```

### Fitted values

The fit has one component, with a slope close to -1.5.

```@example mapple
betas(m), breakfrequencies(m)
```

The last entry of [`breakfrequencies`](@ref) marks the end of the fitted range.
Only the preceding entries indicate changes in slope.

Now let's look at the center frequencies, full widths at half maximum, and heights of the peaks.

```@example mapple
peakparams_hz(m)
```

The fit has two peaks. The second is centered near 10 Hz, as expected.
The first, near 2 Hz, is much harder to see in the plot.
The peaks have similar heights, but the background is much higher at 2 Hz.

### Controlling the fit

To keep just the most prominent peak, set `peaks = 1`.
You can also raise `peak_threshold` to make automatic detection more selective.

Let's use one power law and fix the slope to the value we used to generate the noise.
When you specify the number of components, `fit` gives you the initial estimate.
Use [`fit!`](@ref) to refine it in place.

```@example mapple
m2 = fit(MAPPLE, Slog; components = 1, peaks = 1)   # a rough fit
fit!(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
betas(m2), peakcentres(m2)
```

`w = true` weights each point by its [spacing in log frequency](@ref logweights).
On our evenly spaced grid the weights are equal.
They affect the refinement on uneven grids. Peak detection ignores them.

!!! info
    With an integer `components`, passing `w` to `fit` gives an `ArgumentError`. Pass it to `fit!` as above.
    With the default `components = :auto`, you can pass `w` directly to `fit`.

### Fixed parameters

To find the labels you can use with `fix`, call [`freelabels`](@ref).

```@example mapple
freelabels(m, Slog)
```

Use the model's internal units. Frequencies and amplitudes are on a log-10 scale.
The width parameter `log_σ` is `atanh(σ / f)` for a Gaussian with standard deviation `σ` centered at frequency `f`.

When fitting several candidate models, pass `fix` in `refine`.
The fit skips a label for models where it doesn't apply and throws an error if no model contains that label.
Fixed parameters don't count toward the BIC penalty.

### Uncertainty

[`stderror`](@ref) gives us the standard errors in the same units and arrangement as the model parameters.

```@example mapple
se = stderror(m, Slog)
se.log_A, se.components[1].β
```

For our second model, pass the same `w` and `fix` arguments as in the fit.
Notice that the standard error of the fixed slope is zero.

```@example mapple
se2 = stderror(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
se2.log_A, se2.components[1].β
```

!!! warning "Correlated residuals"
    `stderror` and [`vcov`](@ref) assume independent residuals of equal variance.
    If residuals at neighboring frequencies are positively correlated, these errors can be too small.
    See [`vcov`](@ref) before reporting uncertainties for an averaged spectrum.

### Plain vectors

For vectors of log-10 frequencies and log-10 power, use [`fit_mapple`](@ref).
The second call refines the estimate from the first.

```@example mapple
f = collect(lookup(Slog, 𝑓))
log_f, log_s = log10.(f), log10.(parent(Slog))
init = fit_mapple(log_f, log_s; components = 1)
params = fit_mapple(log_f, log_s, init; fix = ["components[1].β" => -2.0])
params.components[1].β
```

## Reference

```@docs
findpeaks
maskpeaks
maskpeaks!
```

### Model

```@docs
MAPPLE
mapple
fit(::Type{MAPPLE}, ::DimensionalData.AbstractDimVector)
fit!(::MAPPLE, ::DimensionalData.AbstractDimVector)
fit_mapple
predict(::MAPPLE, ::Any)
logweights
```

### Parameters

```@docs
betas
breakpoints
breakfrequencies
peakfreqs
peaksigmas
peakamplitudes
peakcentres
peakbandwidths
peakheights
peakparams
peakparams_hz
```

### Goodness of fit and uncertainty

```@docs
rsquared
mapple_residuals
mapple_loss
vcov(::MAPPLE, ::DimensionalData.AbstractDimVector)
stderror(::MAPPLE, ::DimensionalData.AbstractDimVector)
freelabels
```
