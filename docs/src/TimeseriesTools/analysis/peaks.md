```@meta
CurrentModule = TimeseriesTools
```

# Peaks and spectral fitting

Find peaks in a series or a spectrum, or describe a whole power spectrum by a few numbers: its
slopes, and the position, width, and height of its peaks.

| Task | Function | Package |
|:---|:---|:---|
| Find peaks | [`findpeaks`](@ref) | none |
| Mark the samples that belong to each peak | [`maskpeaks`](@ref) | none |
| Fit slopes and peaks to a spectrum | `fit` with [`MAPPLE`](@ref) | `Optim`, `ForwardDiff` |
| Compare the fit with the spectrum | [`predict`](@ref), [`rsquared`](@ref) | none |
| Read the fitted values | [`betas`](@ref), [`peakcentres`](@ref), and others | none |
| Estimate the errors of the fitted parameters | [`stderror`](@ref), [`vcov`](@ref) | `Optim`, `ForwardDiff` |

## Finding peaks

`findpeaks` returns the value of each peak, its prominence, and the interval that it spans at half its
prominence. The prominence is the height of a peak above the higher of the two valleys that separate it
from higher ground.

This example simulates a noisy series with a 10 Hz rhythm, and finds the most prominent peak of its
power spectrum:

```@example mapple
using TimeseriesTools, Random
Random.seed!(2)
t = 0:0.001:300                                 # 300 s at 1 kHz
ϕ = 2π .* (10 .* t .+ (0.5 / (2π * 0.05)) .* (1 .- cos.(2π * 0.05 .* t)))
rhythm = sin.(ϕ)                                # 10 Hz, varies by ±0.5 Hz
x = colorednoise(t; α = 1.5) .+ 0.5 .* rhythm   # on a 1/f^1.5 background
S = powerspectrum(x, 0.05)
pks, proms, widths = findpeaks(S, 20; N = 1)    # only the most prominent
lookup(pks, 𝑓), widths
```

The peak lies at 9.6 Hz rather than 10 Hz, since the frequency of the rhythm wanders by ±0.5 Hz.

- The second argument is a window: a peak must be the largest value within that many samples on
  either side. If several values are equally large, the first one counts.
- `N` keeps the `N` most prominent peaks.
- The values, prominences, and widths are indexed by the position of each peak, here its frequency.
- `maskpeaks` takes the same arguments, and labels every sample with the index of the peak it belongs to.
- Both functions also accept a multivariate series or spectrum. `dims` is the axis to search, as a number or
  a dimension such as `𝑡`. The default is 1.
- A gap (`NaN` or `missing`) hides the neighboring peaks. With `strict = false`, both functions skip the
  gaps instead.
- Both functions use [`Peaks.jl`](https://github.com/halleysfifthinc/Peaks.jl).

## Fitting a spectrum with MAPPLE

[`MAPPLE`](@ref) (Adaptive Peaks and Power-Law Exponents) describes the shape of a power spectrum on
logarithmic axes: a line with breaks, where its slope changes, and with peaks on top. Use it to turn a
measured spectrum into a few numbers: the slope of each segment of the line, the frequencies where the
slope changes, and the center, width, and height of each peak. If you only need the positions of the
peaks, `findpeaks` is enough.

A straight segment on logarithmic axes is a power law, and its slope is the exponent `β`. For example,
power that falls as 1/f^1.5 has an exponent of -1.5. The whole line is called a broken power law. Its
slope changes smoothly from one segment to the next, and each peak is a Gaussian.

### Preparing the spectrum

Select a range of frequencies that starts above zero, and pass it through [`logsample`](@ref), which
averages the spectrum in bins of equal width on a logarithmic axis:

```@example mapple
Slog = logsample(S[𝑓 = 1 .. 200])
length(S), length(Slog)
```

- The fit minimizes the squared differences in log-10 power, summed over all samples. Without `logsample`,
  most samples lie at high frequencies, where the spectrum is noisy, and they dominate the result.
- The range must start above zero, since zero has no logarithm.
- The lower end of the range sets the width of the bins (see
  [Log-frequency sampling](spectra.md#Log-frequency-sampling)). Here, 1 Hz is twenty times the resolution
  of 0.05 Hz, which gives bins about 0.02 decades wide. A decade is a factor of ten in frequency.
- The fit needs plain numbers. If the spectrum has units, as in the [Quick start](../../quickstart.md),
  use `logsample(ustripall(S)[𝑓 = 1 .. 50])`. The range is in Hz only if the times were in seconds.
- You can skip `logsample` if you set `w = true` (see [Controlling the fit](#Controlling-the-fit)), but
  the fit is then much slower. The peak detection ignores these weights, so it takes spikes of noise for
  peaks unless you set `peaks`.

### Running the fit

Load [`Optim`](https://github.com/JuliaNLSolvers/Optim.jl) and `ForwardDiff`, which optimize the
parameters. `fit` then chooses the number of segments, finds the peaks, and returns the fitted model:

```@example mapple
using Optim, ForwardDiff
m = fit(MAPPLE, Slog)
```

The model has one segment (a component in the output), with the exponent of the simulated background,
and two peaks. The peak at 10 Hz is the rhythm. The bump near 2 Hz is about as high, but the background
is ten times higher there, so the bump raises the spectrum by 7%, against 64% at 10 Hz. To leave out such
bumps, set `peaks = 1`, which keeps only the strongest peak, or raise `peak_threshold`: here, 8 removes
the bump.

- `fit` tries 1 to `max_components` segments, and keeps the number with the best Bayesian information
  criterion (BIC), which weighs the quality of a fit against its number of parameters.
- For each number of segments, the peaks are detected in what remains after the line is subtracted.
- With `Optim` and `ForwardDiff` loaded, each of these fits is refined before the comparison, so the
  returned model needs no further refinement. Without them, you get only a rough fit, usually with one
  segment.

### Quality of the fit

[`predict`](@ref) evaluates the fitted model at the frequencies you pass, here to draw it over the
spectrum. [`rsquared`](@ref) returns the coefficient of determination R², and
[`mapple_residuals`](@ref) the difference between the spectrum and the model at each frequency. Both are
computed from the log-10 power.

```@example mapple
using CairoMakie, TimeseriesMakie
f = collect(lookup(Slog, 𝑓))
fig = Figure()
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10,
          xlabel = "Frequency (Hz)", ylabel = "Power",
          title = "R² = $(round(rsquared(m, Slog); digits = 3))")
scatter!(ax, f, collect(parent(Slog)); label = "spectrum")
lines!(ax, f, predict(m, f); color = :crimson, linewidth = 2,
       label = "MAPPLE")
axislegend(ax)
fig
```

### Fitted values

These functions return one value per segment or per peak, either in the units of the spectrum or as the
parameter in the printed model:

| Value | In the units of the spectrum | As a parameter |
|:---|:---|:---|
| Exponent of each segment | [`betas`](@ref) | `betas` |
| Frequency where each segment ends | [`breakfrequencies`](@ref) | [`breakpoints`](@ref) |
| Center of each peak | [`peakcentres`](@ref) | [`peakfreqs`](@ref) |
| Width of each peak | [`peakbandwidths`](@ref) | [`peaksigmas`](@ref) |
| Height of each peak | [`peakheights`](@ref) | [`peakamplitudes`](@ref) |

For the model `m`:

```@example mapple
betas(m), breakfrequencies(m)
```

```@example mapple
peakcentres(m)
```

- The last value of `breakfrequencies` is never a break. The fit holds this value at the top of the
  fitted range, here 204 Hz, to show where the fit ends.
- The parameters for frequencies and heights are in log-10 units.
- `peakbandwidths` returns the full width at half maximum. `peaksigmas` returns the parameter `log_σ`, which is
  `atanh(σ / f)` for a peak at frequency `f` with standard deviation `σ`.

### Controlling the fit

`fit` chooses the segments and the peaks, and [`fit!`](@ref) refines a fitted model in place. These
keywords control them:

| Keyword | Function | Meaning |
|:---|:---|:---|
| `max_components` | `fit` | Largest number of segments to try |
| `components` | `fit` | Number of segments, if you want to set it |
| `peaks` | `fit` | Number of peaks to keep, the strongest first |
| `peak_threshold` | `fit` | How far a peak must stand out from the noise |
| `window` | `fit` | Samples on either side to compare a peak with |
| `w` | `fit`, `fit!` | `true` weights the samples by their spacing |
| `fix` | `fit!` | Parameters to hold at given values |
| `multistart` | `fit!` | Number of extra fits from random starting values |
| `iterations` | `fit!` | Largest number of steps of the optimizer |

`fit` takes the keywords of `fit!` in `refine`, as in `refine = (; multistart = 4)`.

If you set `components`, `fit` returns a rough fit for `fit!` to refine. This example uses one segment
and one peak, and holds the exponent at -1.5:

```@example mapple
m2 = fit(MAPPLE, Slog; components = 1, peaks = 1)   # a rough fit
fit!(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
betas(m2), peakcentres(m2)
```

With `w = true`, each sample is weighted by the width of its bin on the logarithmic frequency axis (see
[`logweights`](@ref)). Set `w` if the samples are not evenly spaced on that axis, since the fit otherwise
follows the range where they are densest.

### Fixed parameters

`fix` holds parameters at values that you choose, for example a slope known from theory, or a break
frequency shared by a set of fits. Each value is paired with the label of its parameter:

```julia
fix = ["components[1].β" => -2.0]
fit(MAPPLE, Slog; refine = (; fix))
```

- [`freelabels`](@ref) lists the labels: `freelabels(m, Slog)`.
- Frequencies and amplitudes are in log-10 units: `"components[1].log_f_stop" => log10(30)` holds a
  break at 30 Hz, in a model with at least two segments.
- The width of a peak is `atanh(σ / f)`, as [above](#Fitted-values): `"peaks[1].log_σ" => atanh(1 / 10)`
  holds a standard deviation of 1 Hz for a peak at 10 Hz.
- A held parameter is left out of the optimization, rather than limited to a narrow interval, and does
  not count as a parameter in the BIC.
- If a label does not exist for some numbers of segments, `fit` skips the label there, so one `fix` can
  serve the whole comparison. A label that never exists throws an error.

### Uncertainty

[`stderror`](@ref) returns the standard error of each parameter, and [`vcov`](@ref) the covariance matrix
of all fitted parameters:

```@example mapple
se = stderror(m, Slog)
se.log_A, se.components[1].β
```

!!! warning "Errors for an averaged spectrum"
    Both functions assume independent residuals, but the residuals of an averaged spectrum are strongly
    correlated, so the errors are too small. Read the warnings in the docstrings of both functions before
    you report these errors.

- The errors are asymptotic, which means that they hold for a large number of samples. They are
  computed from the Hessian, the curvature of the sum of squared residuals at the optimum.
- Neither function knows how the model was fitted, so pass the same `w` and `fix` as to the fit. Held
  parameters then have zero error.
- `freelabels` with the same `fix` lists the fitted parameters, in the order of the covariance matrix.

In the model `m2`, the exponent was held, so its error is zero:

```@example mapple
se2 = stderror(m2, Slog; w = true, fix = ["components[1].β" => -1.5])
se2.log_A, se2.components[1].β
```

### Plain vectors

[`fit_mapple`](@ref) fits vectors of log-10 frequencies and log-10 power. The first call returns a rough
fit, and the second refines it, with the same keywords as `fit!`:

```julia
f = collect(lookup(Slog, 𝑓))
log_f, log_s = log10.(f), log10.(parent(Slog))
init = fit_mapple(log_f, log_s; components = 1)
fit_mapple(log_f, log_s, init; fix = ["components[1].β" => -2.0])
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
