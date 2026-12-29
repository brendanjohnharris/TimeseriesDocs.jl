```@raw html
---
# https://vitepress.dev/reference/default-theme-home-page
layout: home

hero:
  name: "TimeseriesTools"
  text: "Time-series analysis in Julia"
  tagline: "Work with measurements and their sampling times in one array."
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
    details: Create a time series, filter a recording, or compute a power spectrum.
    link: /TimeseriesTools/index
  - icon: 📈
    title: TimeseriesMakie
    details: Plot a trajectory, stack traces, or draw a spike raster with Makie.
    link: /TimeseriesMakie/index
  - icon: ⚖️
    title: Normalization
    details: Fit a normalization to one dataset and apply it to another.
    link: /Normalization/index
  - icon: 🗺️
    title: MoreMaps
    details: Map a function over nested arrays or run it in parallel and follow its progress.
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

[Time series](TimeseriesTools/base/timeseries.md) of brown noise. The axes take their units from the recording.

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

[Power spectrum](TimeseriesTools/analysis/spectra.md) of pink noise on logarithmic axes.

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

[Wavelet spectrogram](TimeseriesTools/analysis/spectra.md#Wavelet-spectrograms) of two tones. The 5 Hz tone plays throughout and the 20 Hz tone starts at 2 s.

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

[Filtering](TimeseriesTools/analysis/filtering.md) a noisy 10 Hz tone. The black line follows the amplitude of the filtered signal in blue.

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

[Downsampling](TimeseriesTools/analysis/interpolation.md#Lower-sampling-rates) from 1 kHz to 100 Hz. Without the filter, a 130 Hz tone appears at 30 Hz (dashed line).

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

[Filling gaps](TimeseriesTools/analysis/interpolation.md#Missing-values) with `impute`. Crosses mark the interpolated values.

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

[Fitting a spectrum](TimeseriesTools/analysis/peaks.md) with `MAPPLE`. The red curve includes a peak near 10 Hz.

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

[Spike trains](TimeseriesTools/analysis/spiketrains.md) with the same mean firing rate. Compare the low-frequency power and the variability of spike counts.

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

[Spike raster](TimeseriesMakie/recipes.md#Spike-raster) of 40 neurons ordered by spike count. Look for the burst at 4 s.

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

[Peri-stimulus time histogram](TimeseriesMakie/recipes.md#PSTH) of the same spikes, now pooled across neurons.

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

[Trajectory](TimeseriesMakie/recipes.md#Trajectory) of a spiral with its projections on the three axis panes.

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

[Traces](TimeseriesMakie/recipes.md#Traces) of six sine waves with different phases, one per column of a matrix.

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

[Variable line width](TimeseriesMakie/recipes.md#Kinetic) for a tone of increasing frequency. The line narrows as the cycles get closer together.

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

[Trail](TimeseriesMakie/recipes.md#Trail) of the last 300 points of a spiral. Older points fade out.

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

[Surrogate data](TimeseriesTools/analysis/surrogates.md). The original and its `NDAAFT` surrogate both have a peak at 8 Hz.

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

[Feature extraction](TimeseriesTools/analysis/features.md) with Catch22. Each point represents one recording, with or without a 2 Hz tone.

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

[Autocorrelation](TimeseriesTools/analysis/stats.md) of a noisy 1 Hz tone. The peaks recur one second apart.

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

[Sigmoid normalization](Normalization/index.md) of a sample of normally distributed values.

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

The examples use the following package versions from `main`.

```@example versions
using TimeseriesTools, TimeseriesMakie, Normalization, MoreMaps, TimeseriesToolsSurrogates, Catch22, TimeseriesFeatures, Markdown # hide
rows = ["| Package | Version |", "|:---|:---|"] # hide
for m in (TimeseriesTools, TimeseriesTools.TimeseriesBase, TimeseriesMakie, Normalization, MoreMaps, TimeseriesToolsSurrogates, Catch22, TimeseriesFeatures) # hide
    push!(rows, "| [`$(nameof(m))`](https://github.com/brendanjohnharris/$(nameof(m)).jl) | $(pkgversion(m)) |") # hide
end # hide
Markdown.parse(join(rows, "\n")) # hide
```

The latest registered versions may be older. You can follow changes in the release notes for [TimeseriesTools](TimeseriesTools/changelog.md), [TimeseriesBase](TimeseriesTools/base/changelog.md), and [MoreMaps](MoreMaps/changelog.md).

```@raw html
</div>
```
