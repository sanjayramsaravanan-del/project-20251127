// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    const button = document.getElementById('demoButton');
    const output = document.getElementById('output');
    let clickCount = 0;

    button.addEventListener('click', function() {
        clickCount++;
        const messages = [
            'Hello! You clicked the button!',
            'Great! You clicked again!',
            'Awesome! Keep clicking!',
            'You are doing great!',
            'This is fun, right?'
        ];
        
        const message = messages[clickCount % messages.length] || `You clicked ${clickCount} times!`;
        
        output.textContent = `${message} (Click count: ${clickCount})`;
        output.classList.add('active');
        
        // Remove active class after animation
        setTimeout(() => {
            output.classList.remove('active');
        }, 500);
    });
});

