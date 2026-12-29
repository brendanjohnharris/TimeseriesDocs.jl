```@raw html
---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "TimeseriesTools"
  text: "Time-series analysis in Julia"
  tagline: "Measurements and sample times in one labeled array."
  image:
    src: /logo.png
    alt: TimeseriesTools logo.
  actions:
    - theme: brand
      text: Get started
      link: /quickstart
    - theme: alt
      text: Tutorial
      link: /TimeseriesTools/tutorial
    - theme: alt
      text: Gallery
      link: "#Gallery"
    - theme: alt
      text: View on GitHub
      link: https://github.com/brendanjohnharris/TimeseriesTools.jl

features:
  - icon: 🧰
    title: TimeseriesTools
    details: Analysis of regular and irregular time series, including multivariate recordings and spike trains.
    link: /TimeseriesTools/index
  - icon: 📈
    title: TimeseriesMakie
    details: Makie recipes for plotting time series and spectra, from spike rasters to trajectories.
    link: /TimeseriesMakie/index
  - icon: ⚖️
    title: Normalization
    details: Estimate a normalization from one array and apply the transformation to new data.
    link: /Normalization/index
  - icon: 🗺️
    title: MoreMaps
    details: Apply a function to nested arrays or combinations of inputs, with options for parallel execution and progress reports.
    link: /MoreMaps/index
---
```

```@raw html
<p style="margin-bottom:2cm"></p>

<div class="vp-doc" style="width:max(80%, min(100%, 640px)); margin:auto">
```

## Gallery

```@setup gallery
using TimeseriesTools, TimeseriesMakie, TimeseriesToolsSurrogates, Normalization, Catch22
using CairoMakie, Foresight, Unitful, Random, Statistics
using DSP, DataInterpolations, Distributions, ContinuousWavelets, Optim, Autocorrelations
import TimeseriesMakie: kinetic, kinetic!, trajectory, trajectory!
Makie.set_theme!(Foresight.foresight(); linecap = :butt,   # round ends would show as dots in a trail
    Kinetic = (; basewidth = 1.5))                         # the line widths of the Makie default theme
Random.seed!(1)
```

```@raw html
<div class="gallery">
```

```@raw html
<figure>
```

```@example gallery
t = range(0, 20; step = 0.005) * u"s" # hide
x = colorednoise(t; α = 2.0) * u"V" # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
plot!(ax, x) # hide
fig # hide
```

**[A labeled series](TimeseriesTools/base/timeseries.md)**. The axes of this brown noise trace take their units from the series, seconds for time and volts for voltage.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
pink = colorednoise(0.0:0.001:100.0; α = 1.0) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10) # hide
plotspectrum!(ax, powerspectrum(pink, 0.1)) # hide
fig # hide
```

**[Power spectrum](TimeseriesTools/analysis/spectra.md)**. For pink noise, the power spectral density falls approximately as ``1/f``. The slope on logarithmic axes is close to −1.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tw = 0:0.002:4 # hide
xw = Timeseries(sin.(2π * 5 .* tw) .+ (tw .> 2) .* sin.(2π * 20 .* tw), tw) # hide
W = waveletspectrogram(xw; pass = 40)[𝑓 = 1 .. 40] # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Frequency (Hz)") # hide
heatmap!(ax, times(W), freqs(W), parent(abs.(W)); colormap = :viridis) # hide
fig # hide
```

**[Wavelet spectrogram](TimeseriesTools/analysis/spectra.md#Wavelet-spectrograms)**. The band at 5 Hz extends across the recording. A second tone at 20 Hz starts at 2 s.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tf = 0:0.001:5 # hide
xf = Timeseries((1 .+ 0.5 .* sin.(2π * 0.5 .* tf)) .* sin.(2π * 10 .* tf) .+ 0.5 .* randn(length(tf)), tf) # hide
xb = bandpass(xf, [8, 12]) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)") # hide
lines!(ax, xf; color = (:gray, 0.5)) # hide
lines!(ax, xb) # hide
lines!(ax, analyticamplitude(xb); color = :black, linewidth = 2) # hide
fig # hide
```

**[Band-pass filter and envelope](TimeseriesTools/analysis/filtering.md)**. The recording (gray) contains a 10 Hz oscillation. The black curve follows the amplitude of the signal after filtering between 8 and 12 Hz (blue).

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
td = 0:0.001:4 # hide
xd = Timeseries(sin.(2π * 3 .* td) .+ sin.(2π * 130 .* td), td) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power", yscale = log10) # hide
lines!(ax, powerspectrum(downsample(xd, 10), 1.0); label = "antialias = true") # hide
lines!(ax, powerspectrum(downsample(xd, 10; antialias = false), 1.0); linestyle = :dash, label = "antialias = false") # hide
axislegend(ax) # hide
fig # hide
```

**[Downsampling](TimeseriesTools/analysis/interpolation.md#Lower-sampling-rates)**. At 100 Hz, a 130 Hz tone appears at 30 Hz (dashed line). Filtering before reducing the sampling rate from 1 kHz suppresses this peak.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
vi = sin.(0.0:0.1:9.9); vi[30:38] .= NaN; vi[60:63] .= NaN # hide
g = Timeseries(vi, 0.0:0.1:9.9) # hide
gaps = isnan.(parent(g)) # hide
filled = impute(g) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
lines!(ax, filled; color = (:gray, 0.6), label = "impute") # hide
scatter!(ax, g; markersize = 7, label = "data") # hide
scatter!(ax, collect(times(g))[gaps], parent(filled)[gaps]; color = :crimson, marker = :xcross, markersize = 11, label = "filled") # hide
axislegend(ax; position = :lb) # hide
fig # hide
```

**[Missing values](TimeseriesTools/analysis/interpolation.md#Missing-values)**. Crosses mark the values that `impute` fits in two gaps. The interpolated values lie on a smooth curve through the samples.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tm = 0:0.001:300 # hide
ϕ = 2π .* (10 .* tm .+ (0.5 / (2π * 0.05)) .* (1 .- cos.(2π * 0.05 .* tm))) # hide
xm = colorednoise(tm; α = 1.5) .+ 0.5 .* sin.(ϕ) # hide
Sm = logsample(powerspectrum(xm, 0.05)[𝑓 = 1 .. 200]) # hide
m = fit(MAPPLE, Sm; peaks = 1) # hide
fm = collect(lookup(Sm, 𝑓)) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10, xticks = [1, 10, 100], xlabel = "Frequency (Hz)", ylabel = "Power") # hide
scatter!(ax, fm, collect(parent(Sm)); markersize = 9, color = (:gray, 0.6)) # hide
lines!(ax, fm, predict(m, fm); color = :crimson, linewidth = 2) # hide
fig # hide
```

**[MAPPLE spectral fit](TimeseriesTools/analysis/peaks.md)**. The fitted spectrum (red) has a Gaussian peak near 10 Hz above a power-law background.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
fs = 0.5:0.5:60 # hide
average(shape, scale) = mean(powerspectrum(gammarenewal(4000, shape, scale), fs; method = :schild) for _ in 1:100) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Frequency (Hz)", ylabel = "Power") # hide
lines!(ax, average(2.0, 0.025); label = "gamma, shape 2") # hide
lines!(ax, average(1.0, 0.05); label = "Poisson") # hide
ax2 = Axis(fig[1, 2]; xscale = log10, xlabel = "Bin width (s)", ylabel = "Fano factor", xticks = ([0.1, 1, 10], ["0.1", "1", "10"])) # hide
lines!(ax2, fano_factor(gammarenewal(4000, 2.0, 0.025))) # hide
lines!(ax2, fano_factor(gammarenewal(4000, 1.0, 0.05))) # hide
Legend(fig[2, 1:2], ax; orientation = :horizontal, framevisible = false) # hide
fig # hide
```

**[Spike spectrum and Fano factor](TimeseriesTools/analysis/spiketrains.md)**. Both processes have the same mean firing rate. The more regular spikes (blue) have less low-frequency power and less variable counts in 1 s bins.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
rates = shuffle(range(2, 20, length = 40)) # hide
spikes = map(rates) do r # hide
    s = cumsum(randexp(300) ./ r) # background spikes at rate r # hide
    sort(vcat(s[s .< 10], 4 .+ 0.1 .* randn(round(Int, 2r)))) # plus a burst at 4 s # hide
end # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Neuron") # hide
spikeraster!(ax, spikes; sortby = :rate) # hide
fig # hide
```

**[Spike raster](TimeseriesMakie/recipes.md#Spike-raster)**. Each row shows one neuron, with the highest spike counts at the top. A burst near 4 s extends across all 40 rows.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Time (s)", ylabel = "Spikes / s") # hide
psth!(ax, reduce(vcat, spikes); binwidth = 0.25) # hide
fig # hide
```

**[Peri-stimulus time histogram](TimeseriesMakie/recipes.md#PSTH)**. Pooling the spikes in 250 ms bins gives a population rate above 2,000 spikes per second during the burst.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
φ = 0:0.05:(8π) |> reverse # hide
zc = φ .* exp.(φ .* im) # hide
xs, ys = real.(zc), imag.(zc) # hide
zs = xs .* ys ./ 10 # hide
limits = (extrema(xs), extrema(ys), extrema(zs)) # hide
fig = Figure(size = (520, 400)) # hide
ax = Axis3(fig[1, 1]; limits) # hide
trajectory!(ax, xs, ys, zs; color = :speed, linewidth = 2) # hide
shadows!(ax, xs, ys, zs; limits, color = (:gray, 0.6), linewidth = 0.7) # hide
fig # hide
```

**[Trajectory with shadows](TimeseriesMakie/recipes.md#Trajectory)**. The color of the spiral gives the distance between successive points. The gray curves are projections onto the three axis planes.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
xt = 0:0.1:10 # hide
yt = range(0, π, length = 6) # hide
Z = stack([sin.(xt .+ i) for i in yt]) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
p = traces!(ax, xt, yt, Z; spacing = :even, offset = 1.5) # hide
Colorbar(fig[1, 2], p) # hide
fig # hide
```

**[Traces](TimeseriesMakie/recipes.md#Traces)**. Each column of the matrix contains a sine wave. Color indicates the phase shift in radians.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tk = range(0, 1, length = 3000) # hide
chirp = sin.(2π .* (1 .+ 12 .* tk) .* tk) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
hidedecorations!(ax) # hide
kinetic!(ax, tk, chirp) # hide
fig # hide
```

**[Kinetic](TimeseriesMakie/recipes.md#Kinetic)**. The frequency of this tone increases over time. The line narrows where successive cycles are closer together.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]) # hide
hidedecorations!(ax) # hide
trail!(ax, xs, ys; color = 1:length(xs), n_points = 300) # hide
fig # hide
```

**[Trail](TimeseriesMakie/recipes.md#Trail)**. The last 300 points trace a spiral toward the center. The earliest points are the faintest.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
ts = 0:0.001:20 # hide
xs2 = colorednoise(ts; α = 1.0) .+ sin.(2π * 8 .* ts) # hide
s2 = surrogenerator(xs2, NDAAFT())() # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xscale = log10, yscale = log10, xlabel = "Frequency (Hz)", ylabel = "Power") # hide
lines!(ax, powerspectrum(xs2, 0.1)[2:end]; label = "original") # hide
lines!(ax, powerspectrum(s2, 0.1)[2:end]; linestyle = :dash, label = "surrogate") # hide
axislegend(ax) # hide
fig # hide
```

**[Surrogate data](TimeseriesTools/analysis/surrogates.md)**. The randomized series (dashed) retains the 8 Hz peak in the original spectrum.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
tf = 0:0.01:10 # hide
rhythm() = 0.4 .* sin.(2π .* (2 .* tf .+ rand())) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "low_freq_power", ylabel = "forecast_error") # hide
for (label, signal) in ("noise" => () -> 0, "weak rhythm in noise" => rhythm) # hide
    X = Timeseries(stack(randn(length(tf)) .+ signal() for _ in 1:50), tf, Obs(1:50)) # hide
    scatter!(ax, parent(c22[[:low_freq_power, :forecast_error]](X)); label) # hide
end # hide
axislegend(ax) # hide
fig # hide
```

**[Feature extraction](TimeseriesTools/analysis/features.md)**. Each point represents one time series. Adding a 2 Hz tone to noise tends to increase low-frequency power and reduce forecast error.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
ta = 0:0.01:60 # hide
xa = Timeseries(sin.(2π .* ta) .+ randn(length(ta)), ta) # hide
r = fftacf(xa, 0:300; demean = true, normalize = true) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Lag (s)", ylabel = "Autocorrelation") # hide
lines!(ax, times(r), collect(r)) # hide
fig # hide
```

**[Autocorrelation](TimeseriesTools/analysis/stats.md)**. The peaks recur at lags of one second, the period of the 1 Hz oscillation in the noise.

```@raw html
</figure>
```

```@raw html
<figure>
```

```@example gallery
xn = 1.25 .* randn(300) .+ 1.0 # hide
yn = normalize(xn, fit(Sigmoid, xn)) # hide
fig = Figure(size = (520, 340)) # hide
ax = Axis(fig[1, 1]; xlabel = "Input", ylabel = "Output") # hide
scatter!(ax, xn, yn; markersize = 6, color = (:black, 0.5)) # hide
fig # hide
```

**[Normalization](Normalization/index.md)**. `Sigmoid` maps the sample mean to 0.5. Values below and above the mean approach 0 and 1, respectively, as the distance from the mean increases.

```@raw html
</figure>
```

```@raw html
</div>
```

```@example gallery
Makie.set_theme!() # hide
nothing # hide
```

## Package versions

The examples and figures use the `main` branches of the packages listed below.
The latest registered releases may differ from these versions.

```@example versions
using TimeseriesTools, TimeseriesMakie, Normalization, MoreMaps, TimeseriesToolsSurrogates, Catch22, CatchaMouse16, TimeseriesFeatures, Markdown # hide
rows = ["| Package | Version |", "|:---|:---|"] # hide
for m in (TimeseriesTools, TimeseriesTools.TimeseriesBase, TimeseriesMakie, Normalization, MoreMaps, TimeseriesToolsSurrogates, Catch22, CatchaMouse16, TimeseriesFeatures) # hide
    push!(rows, "| [`$(nameof(m))`](https://github.com/brendanjohnharris/$(nameof(m)).jl) | $(pkgversion(m)) |") # hide
end # hide
Markdown.parse(join(rows, "\n")) # hide
```

See the changelogs for [TimeseriesTools](TimeseriesTools/changelog.md),
[TimeseriesBase](TimeseriesTools/base/changelog.md), and [MoreMaps](MoreMaps/changelog.md).

```@raw html
</div>
```
