# Twiggy Genie — System Architecture

Twiggy Genie is an end-to-end AI food-ordering system built on the **Model Context Protocol (MCP)**. It separates LLM reasoning from transactional safety by keeping all dietary, allergen, budget, and confirmation checks enforced deterministically inside the Commerce API.

## High-Level Flow