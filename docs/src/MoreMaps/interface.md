```@meta
CurrentModule = MoreMaps
```

# Extending MoreMaps

## A new backend

A [backend](backends.md) schedules the calls to the mapped function.
Here we divide the indices between two tasks. One takes the odd indices and the other takes the even indices.

```@example interface
using MoreMaps

struct Halves <: MoreMaps.Backend end
const HalvesChart = Chart{L, B} where {L, B <: Halves}
nothing # hide
```

The alias `HalvesChart` selects charts with backend type `B <: Halves` and any [leaf type](leaf.md) `L`.
Define `MoreMaps._map` for these charts and use [`MoreMaps._run_map`](@ref) to allocate the result and manage the logger.

```@example interface
function MoreMaps._map(f, C::HalvesChart, itrs...)
    return MoreMaps._run_map(f, C, itrs) do g, ys, idxs, xs
        compute(range) = for i in range
            x = map(Base.Fix2(getindex, i), xs)    # v[i] for v in xs
            @inbounds ys[i][] = g(i, x...)
        end
        @sync for start in 1:2
            Threads.@spawn compute(start:2:length(idxs))
        end
    end
end

map(x -> x^2, Chart(Halves()), 1:6)
```

The two tasks write to alternate positions in the result.
For each index `i`, the entries of `xs` provide a view into each input.
`g(i, x...)` applies `f` to the values in those views and reports progress.
The assignment to `ys[i][]` writes the result through a zero-dimensional view.

Use `@sync` to wait for both tasks, since `_run_map` closes the logger when the `do` block returns or throws an exception.

```@docs
MoreMaps._run_map
```

## A new progress logger

A [logger](progress.md) can count the completed calls from both tasks.
Use an atomic counter so that simultaneous increments both contribute to the total.

```@example interface
struct Counter <: MoreMaps.Progress
    n::Threads.Atomic{Int}
end
Counter() = Counter(Threads.Atomic{Int}(0))

MoreMaps.init_log!(P::Counter, total::Int) = (P.n[] = 0)
MoreMaps.log_log!(P::Counter, i::Int) = Threads.atomic_add!(P.n, 1)
MoreMaps.close_log!(P::Counter) = nothing
nothing # hide
```

`init_log!` resets the count at the start of each map and `log_log!` increments the count for each result.
`close_log!` runs even when the mapped function throws an exception. The counter requires no further action at that point.

Pass the counter to the same chart as `Halves()` to check that the two tasks report all six results.

```@example interface
P = Counter()
map(x -> x^2, Chart(Halves(), P), 1:6)
P.n[]
```

### Optional methods

If you need the result `y` as well as the index, define `MoreMaps.log_log!(P, i, y)`.
To access the chart at initialization, define `MoreMaps.init_log!(P, total, C)`.
Both methods fall back to the two-argument versions by default.

### Events from several processes

[`CallbackLogger`](progress.md#CallbackLogger) passes individual results to a function on the process that called `map`.
For a custom logger that receives events from workers, define a subtype of `MoreMaps.ChannelProgress`.
The logger needs a channel for the events and a task to read from the channel.

```@example interface
using Distributed: RemoteChannel

mutable struct MyLogger <: MoreMaps.ChannelProgress
    channel::Union{Nothing, RemoteChannel{Channel{Bool}}}
    consumer::Union{Nothing, Task}
    # your own fields
end
```

Keep the field names `channel` and `consumer`. When sending the logger to a worker, `MoreMaps` replaces the consumer task with `nothing`.
The channel can also start as `nothing` if you create it in `init_log!`.

For example, [`LogLogger`](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/src/LogLogger.jl) opens a channel with `MoreMaps._open_channel!(P, Bool, buffer)`, where `buffer` is the queue size.
Each call to `MoreMaps._report!(P, true)` sends an update and allows the consumer to run on the same thread.
At the end of the map, `MoreMaps._close_consumer!(P, false)` sends the final event and waits for the consumer to finish.
