# Additional Code Reading Prompt Patterns

## The "Teach Me to Fish" Pattern

Instead of asking for a solution, ask the LLM to teach you the concepts you need to solve the problem yourself.

**Instead of:**

```markdown
Write a function to validate email addresses.
```

**Try:**

```markdown
I need to validate email addresses, but I'm weak on regular expressions, and need to improve.

Can you:

1. Explain what makes an email address valid or invalid
2. Break down a regex pattern for email validation piece by piece
3. Show me how to test it with different inputs
4. Explain common mistakes people make with email validation

It's important to me to write the function myself, but I'll get you to review it.
```

This pattern prioritizes learning over getting code quickly. You build understanding that transfers to future problems.

## The "Incremental Complexity" Pattern

Start simple and gradually add complexity, asking the LLM to explain each step.

````markdown
We're building a user authentication system, and I want to do it incrementally.
At each step, I want you to explain what we're adding and why. My goal is to
understand the process as well as the end product.

Step 1: Start with the simplest possible version - just username and password storage.

```python
# Your simple version here
# ...
```

Now explain:

- What are the security problems with this?
- What should we add next?
- Why is that the next priority?

Then we'll add that feature and repeat until we've built the whole thing.
Try to use DIFFs when changing things in subsequent steps vs. repeating everything.
````

This pattern mirrors how experienced developers actually build systems incrementally. You learn to think about priorities and evolution.

## The "Rubber Duck" Pattern

Use the LLM as a [rubber duck debugging](https://en.wikipedia.org/wiki/Rubber_duck_debugging) partner, but make it interactive.

````markdown
I'm going to walk through this function step by step.
I want you to follow along and point out where my logic might be flawed:

```python
def calculate_average(numbers):
    total = 0
    count = 0
    for num in numbers:
        if num > 0:
            total += num
            count += 1
    return total / count
```

My goal is for this function to calculate the average of positive numbers in an array.

My reasoning goes like this:

1. I initialize total and count to 0
2. I loop through each number
3. If the number is positive, I add it to total and increment count
4. Finally, I return total divided by count

Where does my reasoning break down? What am I not considering?
````

Unlike traditional rubber duck debugging, the LLM can actually respond with questions and observations, making it a more active learning tool.

## The "Code Archaeology" Pattern

When reading existing code (from GitHub or elsewhere), use the LLM to help you excavate its history and reasoning.

````markdown
I'm trying to make a change to some code, and need to understand it in the
context of its GitHub repository:

```diff
[Include the DIFF you extracted earlier]
```

Help me understand:

1. What problem was this change trying to solve?
2. What was wrong with the old approach?
3. What assumptions does the new code make?
4. What could still go wrong?
5. How would I test this change?
6. What documentation should accompany this?

Help me understand the thinking behind this change, not just what it does.
````

This pattern is particularly powerful when combined with the GitHub extraction techniques we learned earlier. You're not only reading the code, but also unlocking the evolution of a codebase.

## The "Constraint Violation" Pattern

Ask the LLM to intentionally break your code or violate constraints, then explain what happens.

````markdown
Here's my function:

```javascript
function getUserById(id) {
  return users.find((user) => user.id === id);
}
```

Now show me:

1. Five different ways this could fail
2. What happens in each failure case
3. How I should handle each case
4. What tests I should write

Be creative. I want you to think hard about edge cases I might not have considered.
````

This helps you develop the paranoid mindset that experienced developers have, always thinking about what could go wrong.

## The "Alternative Universe" Pattern

Ask the LLM to show you how the same problem would be solved in different contexts or paradigms.

````markdown
I have this object-oriented solution:

```python
class ShoppingCart:
    def __init__(self):
        self.items = []

    def add_item(self, item):
        self.items.append(item)

    def get_total(self):
        return sum(item.price for item in self.items)
```

I'm interested in thinking about how to solve it in other styles. Show me:

1. How would this look in a functional programming style?
2. How would this look using just data structures (no classes)?
3. What are the trade-offs of each approach?
4. When would each approach be better?

Help me understand different ways of thinking about this problem.
````

This pattern expands your mental model of programming and helps you see that there are many valid approaches to the same problem.
