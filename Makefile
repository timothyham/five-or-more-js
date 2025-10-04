# Five or More - Build and Package Makefile

# Variables
PROJECT_NAME = five-or-more-js
BUILD_DIR = dist
DATA_DIR = data
PACKAGE_NAME = $(PROJECT_NAME).tar.gz

# Default target
.PHONY: all
all: package

# Install dependencies
.PHONY: install
install:
	npm install

# Build the project
.PHONY: build
build: install
	npm run build

# Clean build artifacts
.PHONY: clean
clean:
	rm -rf $(BUILD_DIR)
	rm -f $(PACKAGE_NAME)

# Package for deployment
.PHONY: package
package: build
	tar -czf $(PACKAGE_NAME) $(BUILD_DIR) $(DATA_DIR) index.html
	@echo "Package created: $(PACKAGE_NAME)"

# Deploy target (creates package and shows deployment info)
.PHONY: deploy
deploy: package
	@echo "Deployment package ready: $(PACKAGE_NAME)"
	@echo "To deploy to remote server, use:"
	@echo "  scp $(PACKAGE_NAME) user@server:/path/to/deployment/"
	@echo "  ssh user@server 'cd /path/to/deployment && tar -xzf $(PACKAGE_NAME)'"

# Show help
.PHONY: help
help:
	@echo "Available targets:"
	@echo "  install  - Install npm dependencies"
	@echo "  build    - Build the project (TypeScript + bundle)"
	@echo "  package  - Build and create deployment tar.gz"
	@echo "  deploy   - Create package and show deployment commands"
	@echo "  clean    - Remove build artifacts"
	@echo "  help     - Show this help message"