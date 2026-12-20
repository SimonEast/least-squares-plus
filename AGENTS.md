This repo contains experimental scripts for playing with least squares adjustments in surveying (or similar approaches) -- testing various algorithms, approaches, and parameters to determine what works well in different scenarios.

To execute JS scripts, run `node [path/to/script.js]`

Scripts currently use the ml-levenberg-marquardt npm package as that was recommended as perhaps the best one for least squares, but it does have the weakness that it was designed to converge towards a zero-residual scenario. Survey adjustments rarely converge to zero. Instead, the `maxIterations` option is the de-facto stopping criterion. This means that the final solution is the best found within the iteration limit, not necessarily the best overall. In practice, this seems to work well, but be aware.

For source code to the ml-levenberg-marquardt module, see:
- `./node_modules/ml-levenberg-marquardt/src/*.ts` for TypeScript source code
- `./node_modules/ml-levenberg-marquardt/lib/*.js` for compiled JavaScript

For the ml-levenberg-marquardt README, see `./node_modules/ml-levenberg-marquardt/README.md`

## Coding style

Please use a clear, descriptive coding style and add comments to explain your thinking and approach, especially if it's not obvious. This is an experimental repo for learning and exploration, so clarity and readability are more important than brevity, cleverness or performance. 