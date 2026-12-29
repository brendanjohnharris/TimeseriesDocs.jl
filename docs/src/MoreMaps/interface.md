```@meta
CurrentModule = MoreMaps
```

# Extending MoreMaps

## A new backend

Let's make a [backend](backends.md) that starts two tasks, one for the odd indices and one for the even ones.
First we need a subtype of `MoreMaps.Backend`.

```@example interface
using MoreMaps

struct Halves <: MoreMaps.Backend end
const HalvesChart = Chart{L, B} where {L, B <: Halves}
nothing # hide
```

`HalvesChart` is short for any chart with our backend.
The first type parameter `L` is the [leaf type](leaf.md) and the second one `B` is the backend type.

Now we can define a method of `MoreMaps._map` for these charts.
[`MoreMaps._run_map`](@ref) allocates the output and handles progress reporting.
We specify how to distribute the work in the `do` block.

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

For each `i` in `eachindex(idxs)` we take the corresponding views from the inputs `xs`.
Calling `g(i, x...)` applies `f` to the values in those views and reports progress.
The double indexing in `ys[i][]` writes the result into a zero-dimensional view of the output.
Use `@sync` to wait for both tasks before leaving the block.

```@docs
MoreMaps._run_map
```

## A new progress logger

Did we report every result? We can check by writing a [logger](progress.md) that counts the calls.
Since both tasks may update the count at the same time, we'll use an atomic counter.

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

`init_log!` resets the counter at the start of the map and `log_log!` increments it for each result.
`_run_map` calls `close_log!` at the end, even if `f` throws an error. Our counter needs no cleanup.

```@example interface
P = Counter()
map(x -> x^2, Chart(Halves(), P), 1:6)
P.n[]
```

### Optional methods

If you need the result `y` as well as its index, define `MoreMaps.log_log!(P, i, y)`.
To access the chart `C` at the start of a map, define `MoreMaps.init_log!(P, total, C)`.
Both calls fall back to the two-argument methods by default.

### Events from several processes

To receive each result in the process that called `map`, you can use [`CallbackLogger`](progress.md#CallbackLogger).
For a custom logger that collects events from several processes, subtype `MoreMaps.ChannelProgress`.
You'll need a `RemoteChannel` to send the events and a task to read them.

```@example interface
using Distributed: RemoteChannel

mutable struct MyLogger <: MoreMaps.ChannelProgress
    channel::Union{Nothing, RemoteChannel{Channel{Bool}}}
    consumer::Union{Nothing, Task}
    # your own fields
end
```

Keep these field names. When a logger is sent to a worker, `MoreMaps` replaces `consumer` with `nothing`.
The channel can also start out as `nothing` if you create it in `init_log!`.

For example, [`LogLogger`](https://github.com/brendanjohnharris/MoreMaps.jl/blob/main/src/LogLogger.jl) opens a channel with `MoreMaps._open_channel!(P, Bool, buffer)`, where `buffer` is the queue size.
Each `MoreMaps._report!(P, true)` sends an update and gives the consumer a chance to run on the same thread.
`MoreMaps._close_consumer!(P, false)` signals the end of the map and waits for the consumer to finish.
