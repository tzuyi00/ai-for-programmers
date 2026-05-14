# Bash One-Liner Explanations

Bash One-Liners compose various Unix commands into a single invocation. They are extremely powerful, but also very terse and hard to understand, especially for beginners.

Consider `sort filename.txt | uniq` which removes duplicate lines from a file or `cat application.log | grep error | wc -l` which counts the number of lines in `application.log` that have the word `error` in them.

In this walkthrough, we are trying to use an LLM to explain Bash one-liners to our users, and need to figure out how to do this most effectively, balancing accuracy, cost, and speed.

## Examples

What do each of these do? Can you explain them?

1. `cd -`
2. `pwd`
3. `ls | wc -l`
4. `history | grep find`
5. `ps aux | grep node | grep -v "Visual Studio Code"`

## Code

1. [Simple example "app"](./step-01.js)
2. [Synthetic dataset generation](./step-02.py)
3. [Run evals on multiple models and score](./step-03.js)
4. [LLM as a Judge to score model outputs](./step-04.py)
